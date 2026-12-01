/*
 * ETIESF-2027 — CENTRAL CONFIGURATION
 * Edit this one file to update dates, deadlines, links and the schedule on every page.
 * All dates and times are Indian Standard Time (IST, UTC+5:30).
 *   Date only:      "2027-08-13"
 *   Date and time:  "2027-08-13T09:30"
 * Leave a value as "" to show "To Be Announced".
 *
 * Every date, fee and contact detail shown on the pages AND in the chat assistant comes from
 * this file, so one edit here updates the whole site.
 */
window.CONFIG = {
  conferenceStart: "2027-09-23",   // add a time when confirmed, e.g. "2027-08-13T09:30"
  conferenceEnd:   "2027-09-24",   // e.g. "2027-08-14T17:00"

  links: {
    registration: "",   // official registration page URL
    submission:   "",   // paper submission portal URL (e.g. a conference management system)
    templateWord: "https://www.ieee.org/conferences/publishing/templates.html",   // IEEE official templates page
    templateLatex: "https://www.ieee.org/conferences/publishing/templates.html",
    sponsorBrochure: "",
    // Social buttons in the footer stay hidden until a link is added here.
    linkedin: "", x: "", youtube: "", facebook: ""
  },

  // Main contact email: used by the contact form, the chat assistant and the Contact page.
  // Replace with the official conference email once it exists (e.g. etiesf2027@skitm.in).
  contactEmail: "sanjaypurkar@skitm.in",

  // Contact persons: shown on the Contact page, in the footer and by the chat assistant.
  contacts: [
    { name: "Dr. Mamta Anand", email: "mamtaanand@skitm.in", phone: "+91 88179 77448" },
    { name: "Dr. Ratnalata Gupta", email: "ratnalatagupta@skitm.in", phone: "+91 93997 18749" },
    { name: "Dr. Dharmendra Choukse", email: "dharmendrachoukse@skitm.in", phone: "+91 94066 51114" }
  ],

  // Contact form backend. Leave "" until a service (e.g. Formspree, a college mail API) is set up.
  // When set, the form POSTs JSON {name,email,subject,message} to this URL.
  // When empty, the form opens the visitor's email app with the message ready to send to contactEmail.
  formEndpoint: "",

  // Deadlines close at 11:59 PM IST on the date given.
  deadlines: [
    { key: "open",     label: "Paper submission opens", date: "" },
    { key: "close",    label: "Paper submission closes", date: "2027-06-09" },
    { key: "notify",   label: "Notification of acceptance", date: "2027-08-04" },
    { key: "register", label: "Registration deadline", date: "2027-08-11" },
    { key: "camera",   label: "Copyright & camera-ready paper submission", date: "2027-08-18" }
  ],
  // Shown under the deadline lists. Set to "" once the dates are final.
  deadlineNote: "Dates other than the conference dates are tentative and may be revised as per the conference schedule.",

  // Registration fees (IEEE member / non-IEEE member).
  fees: [
    { category: "Student (UG / PG / Research Scholar)", member: "₹7,000", nonMember: "₹7,500" },
    { category: "Professional (Academician)",           member: "₹7,500", nonMember: "₹8,000" },
    { category: "Industry Participant",                 member: "₹8,000", nonMember: "₹8,500" },
    { category: "Foreign Author",                       member: "US$125", nonMember: "US$150" },
    { category: "Attendees",                            member: "₹1,500", nonMember: "₹2,000" }
  ],
  // Leave "" if not yet decided; the sentence is then left out.
  gstNote: "",                       // e.g. "All fees are inclusive of 18% GST."
  extraPage: { inr: "INR 500", usd: "USD 15" },
  travelSupport: "₹1,500",

  bank: {
    holder: "Shivajirao Kadam Institute of Technology & Management - Technical Campus",
    type: "Current account",
    number: "657505601548",
    name: "ICICI Bank",
    branch: "VCC Branch, Gumasta Nagar",
    ifsc: "ICIC0006575",
    swift: ""                        // for foreign authors paying in USD; ask the bank for the SWIFT/BIC code
  },

  // Show the invited (not yet confirmed) speakers? Keep false until speakers accept.
  showPendingSpeakers: false,
  // Show the draft programme with bracketed times? Keep false until the programme is final.
  showDraftSchedule: false,

  // Draft programme. Times in [brackets] are placeholders until confirmed.
  schedule: [
    { day: 1, time: "[08:30 – 09:30]", type: "ceremony", title: "Registration and welcome desk", desc: "Collect conference kits and badges at the help desk." },
    { day: 1, time: "[09:30 – 10:30]", type: "ceremony", title: "Inaugural session", desc: "Inauguration in the presence of the Chief Guest [NAME]." },
    { day: 1, time: "[10:30 – 10:45]", type: "ceremony", title: "Welcome address", desc: "Dr. Sanjay T Purkar, Director, SKITM, General Chair." },
    { day: 1, time: "[10:45 – 11:30]", type: "keynote", title: "Keynote address 1: [TALK TITLE]", desc: "[SPEAKER NAME, INSTITUTION]" },
    { day: 1, time: "[11:30 – 11:45]", type: "break", title: "Networking tea break", desc: "Refreshments near the main hall." },
    { day: 1, time: "[11:45 – 13:15]", type: "technical", title: "Technical Session 1 (Tracks 1–3 in parallel)", desc: "Paper presentations. Session chairs to be announced." },
    { day: 1, time: "[13:15 – 14:00]", type: "break", title: "Working lunch", desc: "Dining hall." },
    { day: 1, time: "[14:00 – 14:45]", type: "keynote", title: "Invited talk 2: [TALK TITLE]", desc: "[SPEAKER NAME, INSTITUTION]" },
    { day: 1, time: "[14:45 – 16:15]", type: "technical", title: "Technical Session 2 (Tracks 1–3 in parallel)", desc: "Paper presentations." },
    { day: 1, time: "[16:15 – 17:15]", type: "panel", title: "Panel discussion: [TOPIC]", desc: "Panellists to be announced." },
    { day: 1, time: "[19:30 onwards]", type: "break", title: "Gala dinner", desc: "For registered participants." },
    { day: 2, time: "[09:30 – 10:15]", type: "keynote", title: "Keynote address 3: [TALK TITLE]", desc: "[SPEAKER NAME, INSTITUTION]" },
    { day: 2, time: "[10:15 – 11:45]", type: "technical", title: "Technical Session 3 (Tracks 1–3 in parallel)", desc: "Paper presentations." },
    { day: 2, time: "[11:45 – 12:00]", type: "break", title: "Networking tea break", desc: "Refreshments near the main hall." },
    { day: 2, time: "[12:00 – 13:15]", type: "technical", title: "Technical Session 4 (offline and online)", desc: "Paper presentations, including virtual presenters." },
    { day: 2, time: "[13:15 – 14:00]", type: "break", title: "Working lunch", desc: "Dining hall." },
    { day: 2, time: "[14:00 – 14:45]", type: "keynote", title: "Invited talk 4: [TALK TITLE]", desc: "[SPEAKER NAME, INSTITUTION]" },
    { day: 2, time: "[14:45 – 15:30]", type: "workshop", title: "Workshop: [TITLE]", desc: "[FACILITATOR]" },
    { day: 2, time: "[15:30 – 16:30]", type: "ceremony", title: "Valedictory session and certificate distribution", desc: "Best Paper and Best Presentation awards, and vote of thanks." }
  ],

  // IEEE logo stays hidden until the IEEE MP Section approves technical sponsorship IN WRITING.
  // Then set to true (and update the footer and publication text with the conference record number).
  ieeeApproved: true,   // confirmed by organisers: approved in writing

  // IEEE PDF eXpress conference ID (given by IEEE). Leave "" until received.
  pdfExpressId: "",

  // Set to false before publishing to remove the yellow placeholder highlighting.
  highlightPlaceholders: true
};
