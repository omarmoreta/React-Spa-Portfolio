import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import Intro from "./components/Intro";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";
import About from "./components/About";
import Projects from "./components/Projects";
import Education from "./components/about/Education";
import Experience from "./components/about/Experience";
import Resume from "./components/about/Resume";
import Blackjack from "./components/projects/Blackjack";
import Vday from "./components/projects/Vday";
import Phaser from "./components/projects/Phaser";

const hrefs = (name) =>
  screen.getAllByRole("link", { name }).map((a) => a.getAttribute("href"));

describe("Intro", () => {
  test("shows the greeting and banner under the #home anchor", () => {
    const { container } = render(<Intro />);
    expect(container.querySelector("#home")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Hello, my name is Omar" })
    ).toBeInTheDocument();
    expect(screen.getByAltText("intro banner")).toHaveAttribute("src");
  });
});

describe("TopBar", () => {
  test("links to every section", () => {
    render(<TopBar />);
    expect(hrefs("HOME")).toEqual(["#home"]);
    expect(hrefs("PROJECTS")).toEqual(["#projects"]);
    expect(hrefs("ABOUT")).toEqual(["#about"]);
    expect(hrefs("CONTACT")).toEqual(["#contactME"]);
  });
});

describe("Footer", () => {
  test("links back to the main sections", () => {
    render(<Footer />);
    expect(hrefs("HOME")).toEqual(["#home"]);
    expect(hrefs("PROJECTS")).toEqual(["#projects"]);
    expect(hrefs("ABOUT")).toEqual(["#about"]);
  });
});

describe("About", () => {
  test("renders the education, experience and resume cards", async () => {
    render(
      <Suspense fallback={null}>
        <About />
      </Suspense>
    );
    expect(
      await screen.findByRole("heading", { name: "About Me" })
    ).toBeInTheDocument();
    for (const title of ["Education", "Experience", "Resume"]) {
      expect(await screen.findByText(title)).toBeInTheDocument();
    }
  });
});

describe("Projects", () => {
  test("renders every project card", async () => {
    render(
      <Suspense fallback={null}>
        <Projects />
      </Suspense>
    );
    expect(
      await screen.findByRole("heading", { name: "Projects" })
    ).toBeInTheDocument();
    for (const title of [
      "BlackJack",
      "V-Day Gift Generator",
      "RPG Phaser Game & REST-Rant App",
    ]) {
      expect(await screen.findByText(title)).toBeInTheDocument();
    }
  });
});

describe("about cards", () => {
  test("Education links to the NJIT video", () => {
    const { container } = render(<Education />);
    expect(container.querySelector("video source")).toBeInTheDocument();
    expect(hrefs("NJIT")[0]).toMatch(/^https:\/\//);
  });

  test("Experience links to the TEALS badge", () => {
    render(<Experience />);
    expect(screen.getByText("Experience")).toBeInTheDocument();
    expect(hrefs("TEALS")[0]).toMatch(/credly\.com/);
  });

  test("Resume request jumps to the contact form", () => {
    render(<Resume />);
    expect(hrefs("Request")).toEqual(["#contactME"]);
  });
});

describe("project cards", () => {
  test("Blackjack links to the game and repo", () => {
    render(<Blackjack />);
    expect(hrefs("Play")[0]).toMatch(/^https:\/\//);
    expect(hrefs("GitHub")[0]).toMatch(/github\.com/);
  });

  test("Vday links to the app and repo", () => {
    render(<Vday />);
    expect(hrefs("Gift Ideas")[0]).toMatch(/^https:\/\//);
    expect(hrefs("GitHub")[0]).toMatch(/github\.com/);
  });

  test("Phaser links to REST-rant and both repos", () => {
    render(<Phaser />);
    expect(hrefs("REST-rant")[0]).toMatch(/^https:\/\//);
    expect(hrefs("GitHub")).toHaveLength(2);
  });
});
