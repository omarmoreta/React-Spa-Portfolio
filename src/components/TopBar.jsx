import React from "react";
import Nav from "react-bootstrap/Nav";
import Container from "react-bootstrap/Container";
import Navbar from "react-bootstrap/Navbar";
import Button from "react-bootstrap/Button";
import logo from "../images/OMlogo.jpg";

const TopBar = () => {
  return (
    <Navbar aria-label="Main navigation" collapseOnSelect bg="secondary" expand="lg" fixed="top">
      <Container fluid>
        <Navbar.Brand style={{ color: "white" }} href="#">
          <img src={logo} alt="OM logo" width="40" height="40" />
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="responsive-navbar-nav" />
        <Navbar.Collapse id="responsive-navbar-nav">
          <Nav className="me-auto"></Nav>
          <Nav style={{ color: "white" }}>
            <Nav.Link href="#home">
              {" "}
              <Button variant="secondary" size="md">
                HOME
              </Button>
            </Nav.Link>
            <Nav.Link href="#projects">
              {" "}
              <Button variant="secondary" size="md">
                PROJECTS
              </Button>
            </Nav.Link>
            <Nav.Link href="#about">
              {" "}
              <Button variant="secondary" size="md">
                ABOUT
              </Button>
            </Nav.Link>
            <Nav.Link href="#contactME">
              <Button variant="secondary" size="md">
                CONTACT
              </Button>
            </Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default TopBar;
