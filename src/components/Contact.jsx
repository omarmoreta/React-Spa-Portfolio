import React from "react";
import { useRef, useState } from "react";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import mobileContact from "../images/mobileContact.webp";
import contact from "../images/contact.jpg";

const Footer = React.lazy(() => import("./Footer"));

const MESSAGES = {
  sent: "Email was submitted! I will be in touch as soon as possible!",
  error: "Sorry, your message could not be sent. Please try again later.",
};

const Contact = () => {
  const form = useRef();
  const [status, setStatus] = useState("idle");

  const sendEmail = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form.current));
    setStatus("sending");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.current.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div>
      <Card className="card" style={{ border: "none" }}>
        <picture>
          <source srcSet={mobileContact} type="image/webp" />
          <img
            src={contact}
            alt="contact banner"
            width="1200"
            height="420"
            className="card-img"
            style={{ height: "auto" }}
          />
        </picture>
        <Card.ImgOverlay>
          <Card.Title>
            <h1 id="contactME">Contact Me</h1>
          </Card.Title>
          <div>
            <p style={{ color: "red" }}>Fields marked with * are required.</p>
            <form ref={form} onSubmit={sendEmail} style={{ marginTop: "30px" }}>
              <label htmlFor="name">Name*</label>
              <br />
              <input
                type="text"
                id="name"
                name="name"
                placeholder="Justin Case"
                pattern="[a-zA-Z\s]+"
                required
              />
              <br />
              <label htmlFor="email">Email*</label>
              <br />
              <input
                type="email"
                id="email"
                name="email"
                placeholder="JustinCase@mail.com"
                pattern="^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$"
                required
              />
              <br />
              <label htmlFor="subject">Subject</label>
              <br />
              <input
                type="text"
                id="subject"
                name="subject"
                placeholder="Networking"
              />
              <br />
              <label htmlFor="message">Message*</label>
              <br />
              <textarea
                id="message"
                name="message"
                type="text"
                placeholder="Hi there,
                Thank you for reach out! I will respond back as soon as possible.
                Best,
                Omar"
                rows="5"
                cols="30"
                required
              ></textarea>
              <br />
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="website">Leave this field empty</label>
                <input
                  type="text"
                  id="website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
              <Button
                as="input"
                type="submit"
                value="Submit"
                disabled={status === "sending"}
              />
              <p role="status" style={{ fontWeight: "bold" }}>
                {MESSAGES[status] ?? ""}
              </p>
            </form>
            <Footer />
          </div>
        </Card.ImgOverlay>
      </Card>
    </div>
  );
};

export default Contact;
