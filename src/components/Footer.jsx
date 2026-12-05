import React from "react";
import Nav from "react-bootstrap/Nav";
import Container from "react-bootstrap/Container";
import Navbar from "react-bootstrap/Navbar";
import Button from "react-bootstrap/Button";
import logo from "../images/OMlogo.jpg";
import logoMobile from "../images/Omobile.webp";

const Footer = () => {
  return (
    <div style={{ marginTop: "135px" }}>
      <Navbar bg="secondary">
        <Container
          style={{
            justifyContent: "center",
            alignItems: "center",
            color: "white",
          }}
        >
          <Nav>
            <a href="#home">
              <Button variant="secondary" size="sm">
                HOME
              </Button>
            </a>
            <a href="#projects">
              <Button variant="secondary" size="sm">
                PROJECTS
              </Button>
            </a>
            <a href="#about">
              <Button variant="secondary" size="sm">
                ABOUT
              </Button>
            </a>
            <Nav href="#">
              <source
                src-set={logoMobile}
                alt="mobile logo"
                media="(min-width: 800px)"
              />
              <img src={logo} alt="OM logo" width="40" height="40" />
            </Nav>
          </Nav>
        </Container>
      </Navbar>
    </div>
  );
};

export default Footer;
