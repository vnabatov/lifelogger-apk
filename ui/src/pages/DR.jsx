import React, { useEffect, useState } from 'react';

const CV = () => {
  let [htmlFileString, setHtmlFileString] = useState("");

  async function fetchHtml() {
    const resume = await fetch(`/dr.html`);
    const resumeText = await resume.text();
    // @ts-ignore
    setHtmlFileString(resumeText);
  }
  useEffect(() => {
    fetchHtml();
  }, []);

  return (
    <div>
      <div dangerouslySetInnerHTML={{ __html: htmlFileString }}></div>
    </div>
  );
}

export default CV;
