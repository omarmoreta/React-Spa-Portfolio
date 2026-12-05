import "./App.css";
import React, { Suspense } from "react";
import TopBar from "./components/TopBar";
import Intro from "./components/Intro";
import Spinner from "react-bootstrap/Spinner";

const About = React.lazy(() => import("./components/About"));
const Contact = React.lazy(() => import("./components/Contact"));
const Projects = React.lazy(() => import("./components/Projects"));
const Tools = React.lazy(() => import("./components/Tools"));

function App() {
  return (
    <Suspense
      fallback={
        <Spinner
          animation="border"
          role="status"
          style={{ color: "#00BFFF", width: 40, height: 40 }}
        >
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      }
    >
      <div className="App">
        <TopBar />
        <main>
          <Intro />
          <About />
          <Projects />
          <Tools />
          <Contact />
        </main>
      </div>
    </Suspense>
  );
}

export default App;
