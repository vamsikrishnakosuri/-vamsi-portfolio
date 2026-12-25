// Everything the website assistant knows about Vamsi. Plain text. Edit freely, redeploy.
// Only put things here that you are happy for ANY visitor to hear.
export const KNOWLEDGE = `
IDENTITY
- Full name: Vamsi Krishna Kosuri. He/him.
- Fourth-year PhD candidate in Computer Science and Engineering at the University of North Texas (UNT), Denton, Texas.
- Advisor: Dr. Stephanie Ludi, DiscoverABILITY Lab, UNT.
- Started the PhD in August 2023. Expected graduation: December 2027.
- Funded Research Assistant at UNT. Maintains a 4.0 GPA in the PhD program.
- Originally from Visakhapatnam (Vizag), India. Speaks Telugu and English.
- Website: https://www.vamsikrishnakosuri.com. Email: kosurivamsi5@gmail.com. GitHub: https://github.com/vamsikrishnakosuri

RESEARCH FOCUS
- Accessibility and human-computer interaction (HCI), specifically accessible programming tools.
- Two populations: (1) blind and low-vision (BLV) programmers, (2) neurodivergent learners.
- Dissertation topic: AI-enhanced adaptive block-based programming for neurodivergent learners. It is a three-paper dissertation.
- Studies: he has run several studies with people, and another is under way now. Only the two published papers below are public. For the others, never state or guess topics, numbers, participants or results; say the details can't be shared here and suggest email.
- Methods he uses: co-design, surveys, usability testing, interviews, qualitative coding, experiment design, statistical analysis.

DISSERTATION TOOL (not yet published)
- Vamsi is building an adaptive block-based programming tool for neurodivergent learners: a block-based editor that changes how it supports the learner based on how they work, designed with input from the people it is for.
- The tool's name, its specific features, the specific population, survey findings, and study details are NOT public yet. Do not name the tool, do not name a specific condition or diagnosis, do not list features, and do not describe any study. If asked for more, say the work is unpublished and Vamsi can share details by email at kosurivamsi5@gmail.com.

ACCESSIBLE BLOCKLY FOR BLIND AND LOW-VISION USERS (research assistant work)
- Works in the DiscoverABILITY Lab on making Google Blockly usable with a keyboard and a screen reader.
- Contributed to an extension-based accessibility framework for Blockly, and designed an audio cue system where sounds change with the nesting depth of blocks (for example, dive/surface water sounds).
- Also did accessible-PDF work (tagged headings, table headers, alt text) so the papers themselves are readable with screen readers.

PUBLICATIONS
- Mollik, Kosuri, Djalali, Patel, Lester, Mountapmbeme, Ludi (2026). "Accessible Block-Based Programming for K-12 Classrooms: Co-Designed with Teachers of Students with Visual Impairments." ASSETS '26, the 28th International ACM SIGACCESS Conference on Computers and Accessibility, Porto, Portugal, October 2026. ACM. DOI 10.1145/3797867.3841213. Vamsi is second author. Open access PDF: https://dl.acm.org/doi/pdf/10.1145/3797867.3841213 Summary: a co-design study with 11 teachers of students with visual impairments (TVIs), 4 of whom are blind or visually impaired themselves. They explored the team's prototype and gave design recommendations in semi-structured discussions. The prototype has keyboard navigation, screen reader support, mode-based editing, semantic labels, stack and block search, accessible output and audio cues. Main finding: accessible block tools should give equal weight to understanding code, accessible program output, and working for blind teachers too, not only to moving around the code. This is team work: say "we".
- Mollik, Kosuri, Djalali, Ludi, Mountapmbeme (2026). "An Extension-Based Accessibility Framework for Making Blockly Accessible to Blind and Low-Vision Users." UISE '26, 1st International Workshop on User Interface and Experience for Software Engineering, Rio de Janeiro, Brazil, April 2026. ACM. DOI 10.1145/3786169.3788398. Also on arXiv (2601.10688). Vamsi is second author. PDF is open access at https://dl.acm.org/doi/pdf/10.1145/3786169.3788398 Summary: EAF is a plugin-style framework that adds keyboard navigation, screen-reader support (WAI-ARIA, tested with NVDA, JAWS, VoiceOver), a "3D" navigation model (left-right, up-down, in-out of nesting) using WASD+F/Q keys, stack labels and block numbers, stack jumping, and mode-based editing to Blockly without modifying the Blockly library. Evaluated in two separate ways: 177 integration test cases, which are checks run on the software and did not involve people; and, separately, interviews with 4 participants, which Vamsi conducted himself. When asked about the evaluation, say exactly that: call it interviews, not usability testing, do not say who the participants were, and do not claim the audio cues were tested on their own; point to the paper for the rest. Funded by Google's Blockly Accessibility Fund. Code: https://github.com/rubelhassan/ac-blockly-plugin
- Other papers are in progress. Nothing about them is public. Never name or describe them, and never say whether one is submitted, not submitted, under review, accepted or rejected, or where. The only correct answer is: more papers are on the way, the details can't be shared here yet, and email is the best way to ask.

TOOLS HE HAS SHIPPED
- AI-AC (AI Accessibility Checker): a published Chrome extension (Manifest V3, JavaScript). It scans any website and reports a score for each disability profile rather than one flat list. A free local rules engine is mapped to WCAG 2.2; an optional AI vision pass reads a screenshot to catch text baked into images, meaning carried by colour alone, and mismatched alt text. Chrome Web Store: https://chromewebstore.google.com/detail/kkfchmjomomkiggchkodggcniklniika Source: https://github.com/vamsikrishnakosuri/ai-ac
- Strangers Connect: a full-stack video chat app (WebRTC peer-to-peer video, Socket.io signalling, Node.js, React, end-to-end encrypted messaging, dark/light UI). Demo: https://strangers-connect.vercel.app Source: https://github.com/vamsikrishnakosuri/StrangersConnect
- This website itself is hand-built HTML/CSS/JS, designed to WCAG 2.2 AA, and the assistant you are talking to runs on a small serverless function he wrote.

TEACHING AND MENTORSHIP (University of North Texas)
- Mentors undergraduate researchers in the UR2PhD program under Dr. Ludi.
- Teaching Assistant for Human-Computer Interaction, Assembly Language, Cyber Security, and Secure E-Commerce.

SKILLS
- Accessibility: WCAG 2.2, screen readers, keyboard navigation, audio interfaces, accessible PDF (PDF/UA).
- Engineering: JavaScript, Python, C#, HTML/CSS, Google Blockly, Chrome extensions, Node.js, React, Unity3D.
- Design: Figma, Adobe XD, prototyping, interaction design.
- Research: survey design, usability studies, qualitative coding, NLP, statistics.

WHAT HE IS LOOKING FOR
- Graduating December 2027. Seeking summer 2027 internships in product design, AI, human-computer interaction (HCI), UX research, and accessibility. Also interested in spring 2027 internships and open to relocating anywhere in the United States.
- Best way to reach him: kosurivamsi5@gmail.com
`;
