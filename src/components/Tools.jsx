import React, { useEffect, useState } from "react";
import { Row, Button, Container } from "react-bootstrap";

const Tools = () => {
  const [gitHubName, setGitHubName] = useState("");
  const [gitHubURL, setGitHubURL] = useState("");
  const [gitHubImageURL, setGitHubImageURL] = useState("");

  useEffect(() => {
    fetch("https://api.github.com/users/omarmoreta")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setGitHubName(data.name);
        setGitHubURL(data.html_url);
        setGitHubImageURL(data.avatar_url);
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      <br />
      <Container>
        <Row xxl={2}>
          <Container>
            <img alt="TEALS program badge" src="https://images.credly.com/size/340x340/images/88abc6d6-27c3-4cc4-96fc-78bf7346e9cb/image.png" />
            <img alt="Rutgers Fintech badge" src="https://api.accredible.com/v1/frontend/credential_website_embed_image/badge/76713602" />
          </Container>
          <Container>
            <br />
            <h2>Languages and Tools</h2>
            <br />
            <h3>HTML | CSS | JavaScript | Python | Java</h3>
            <h3>Express | Node | React | Flask</h3>
            <h3>Solidity | Ganache | Truffle | Scikit | Pandas | Numpy</h3>
            <h3>PostgreSQL | MongoDB | Selenium | Cucumber | Cypress</h3>
            <h3>Postman | SoapUI | Gradle | Maven | Bitbucket | Redux</h3>
            <h3>CircleCI | Jenkins | AWS Cloudfront | Sentry</h3>
            <h3>Github | Heroku | Netlify | Vercel | Jira | Confluence</h3>
            <br />
            <div style={{ marginBottom: "10px" }}>
              <a href={gitHubURL || "https://github.com/omarmoreta"} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="lg">
                  GitHub
                </Button>
              </a>
            </div>
          </Container>
        </Row>
        <Row xxl={2}>
          <Container>
            <h1>{gitHubName}</h1>
            {gitHubImageURL && (
              <img
                style={{ borderRadius: "500px", maxWidth: "370px" }}
                src={gitHubImageURL}
                alt="Github profile face"
              />
            )}
          </Container>
        </Row>
      </Container>
    </div >
  );
};

export default Tools;
