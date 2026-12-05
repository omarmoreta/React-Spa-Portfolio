import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Contact from "./components/Contact";
import Tools from "./components/Tools";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Tools", () => {
  test("shows the GitHub profile once the API responds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            name: "Omar Moreta",
            html_url: "https://github.com/omarmoreta",
            avatar_url: "https://example.com/avatar.png",
          }),
      })
    );
    render(<Tools />);

    expect(screen.queryByAltText("Github profile face")).toBeNull();
    expect(
      await screen.findByRole("heading", { name: "Omar Moreta" })
    ).toBeInTheDocument();
    expect(screen.getByAltText("Github profile face")).toHaveAttribute(
      "src",
      "https://example.com/avatar.png"
    );
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/omarmoreta"
    );
    expect(fetch).toHaveBeenCalledWith(
      "https://api.github.com/users/omarmoreta"
    );
  });

  test.each([
    ["a non-ok response", () => Promise.resolve({ ok: false })],
    ["a network failure", () => Promise.reject(new Error("offline"))],
  ])("stays empty on %s", async (_, respond) => {
    const fetchMock = vi.fn().mockImplementation(respond);
    vi.stubGlobal("fetch", fetchMock);
    render(<Tools />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByAltText("Github profile face")).toBeNull();
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/omarmoreta"
    );
  });
});

describe("Contact", () => {
  const renderContact = () =>
    render(
      <Suspense fallback={null}>
        <Contact />
      </Suspense>
    );

  const fillAndSubmit = async () => {
    await screen.findByLabelText("Name*");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name*"), "Justin Case");
    await user.type(screen.getByLabelText("Email*"), "justin@mail.com");
    await user.type(screen.getByLabelText("Subject"), "Networking");
    await user.type(screen.getByLabelText("Message*"), "Hello there");
    await user.click(screen.getByRole("button", { name: "Submit" }));
  };

  test("posts the form to /api/contact, confirms and resets", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    renderContact();
    await fillAndSubmit();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Email was submitted"
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/contact");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      name: "Justin Case",
      email: "justin@mail.com",
      subject: "Networking",
      message: "Hello there",
      website: "",
    });
    expect(screen.getByLabelText("Name*")).toHaveValue("");
  });

  test.each([
    ["the API responds with an error", () => Promise.resolve({ ok: false, status: 502 })],
    ["the network fails", () => Promise.reject(new Error("offline"))],
  ])("shows an error and keeps the input when %s", async (_, respond) => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(respond));
    renderContact();
    await fillAndSubmit();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "could not be sent"
    );
    expect(screen.getByLabelText("Name*")).toHaveValue("Justin Case");
  });

  test("the honeypot field is hidden from assistive tech and unfocusable", async () => {
    renderContact();
    const honeypot = await screen.findByLabelText("Leave this field empty", {
      selector: "input",
    });
    expect(honeypot.closest("[aria-hidden='true']")).not.toBeNull();
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot).toHaveAttribute("autocomplete", "off");
  });

  test("does not submit an invalid email", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderContact();
    await screen.findByLabelText("Name*");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name*"), "Justin Case");
    await user.type(screen.getByLabelText("Email*"), "not-an-email");
    await user.type(screen.getByLabelText("Message*"), "Hello");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("renders the footer navigation", async () => {
    renderContact();
    expect(
      await screen.findByRole("link", { name: "PROJECTS" })
    ).toHaveAttribute("href", "#projects");
  });
});
