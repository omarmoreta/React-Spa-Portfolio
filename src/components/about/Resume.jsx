import React from "react";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Container from "react-bootstrap/Container";
import resume from "../../videos/Resume.mp4";
import resumePoster from "../../images/posters/resume.webp";

const Resume = () => {
  return (
    <Container className="m-0 p-0">
      <video
        width="370"
        height="208"
        poster={resumePoster}
        preload="metadata"
        autoPlay
        loop
        muted
        playsInline
      >
        <source src={resume} type="video/mp4" />
        Your browser does not support the video.
      </video>
      <Card border="secondary" className="card m-3">
        <Card.Body>
          <Card.Title>Resume</Card.Title>
          <Card.Text style={{ fontFamily: "Lucida Sans" }}>
            If you would like a copy of my resume, please click request and fill
            out form and I will get back to you as soon as possible.
          </Card.Text>
          <a href="#contactME" style={{ textDecoration: "none" }}>
            <Button size="lg" variant="secondary">
              Request
            </Button>
          </a>
        </Card.Body>
        <Card.Footer>
          Updated Feb. 9<sup>th</sup>, 2024
        </Card.Footer>
      </Card>
    </Container>
  );
};

export default Resume;
