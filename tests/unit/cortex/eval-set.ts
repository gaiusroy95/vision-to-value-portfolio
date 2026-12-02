/**
 * Retrieval evaluation set for Cortex.
 *
 * Questions are phrased the way a person would ask them — deliberately NOT
 * copied from the passages — each with the passage that answers it.
 * `expected: null` marks questions the library cannot answer.
 */
export const answerable: { question: string; expected: string }[] = [
  { question: "How many days a week can I work from home?", expected: "handbook#remote-work" },
  { question: "Do I need approval to work fully remote?", expected: "handbook#remote-work" },
  { question: "What are the core hours for meetings?", expected: "handbook#working-hours" },
  { question: "How much is the home office allowance?", expected: "handbook#equipment" },
  { question: "When do I have to return my laptop after leaving?", expected: "handbook#equipment" },
  {
    question: "How many vacation days do full-time employees get?",
    expected: "handbook#annual-leave",
  },
  {
    question: "When do I need a medical certificate when I'm sick?",
    expected: "handbook#sick-leave",
  },
  {
    question: "How long must passwords be?",
    expected: "security#passwords-and-multi-factor-authentication",
  },
  {
    question: "Is MFA required for email?",
    expected: "security#passwords-and-multi-factor-authentication",
  },
  {
    question: "How fast must security updates be installed on laptops?",
    expected: "security#device-security",
  },
  {
    question: "What classification does customer shipment data have?",
    expected: "security#data-classification",
  },
  {
    question: "I clicked a phishing email, who do I tell and how quickly?",
    expected: "security#reporting-a-security-incident",
  },
  {
    question: "How quickly do enterprise customers get a first response?",
    expected: "support#response-targets",
  },
  { question: "When is a support ticket escalated?", expected: "support#escalation" },
  { question: "Who can approve a refund of 400 euros?", expected: "support#refunds" },
  { question: "What does SEV1 mean?", expected: "incidents#severity-levels" },
  {
    question: "How long does the on-call engineer have to acknowledge a page?",
    expected: "incidents#on-call",
  },
  {
    question: "How often are status updates posted during a SEV1?",
    expected: "incidents#communication",
  },
  {
    question: "How long are shipment tracking events retained?",
    expected: "product#data-retention",
  },
  { question: "What happens when I exceed the API rate limit?", expected: "product#api-limits" },
];

export const unanswerable: string[] = [
  "What is the capital of France?",
  "Who won the football world cup?",
  "Recommend a good pizza recipe.",
];

/**
 * HELD-OUT set — written after tuning finished and never used to adjust the
 * engine. Its score is the one to quote; the set above informed development.
 */
export const heldOut: { question: string; expected: string }[] = [
  { question: "Can I carry over unused leave into next year?", expected: "handbook#annual-leave" },
  { question: "Should I use the VPN when working from home?", expected: "handbook#remote-work" },
  {
    question: "Where do I store my passwords?",
    expected: "security#passwords-and-multi-factor-authentication",
  },
  {
    question: "When does my laptop screen lock automatically?",
    expected: "security#device-security",
  },
  {
    question: "Can payment details be stored in any system?",
    expected: "security#data-classification",
  },
  { question: "How should support replies be signed?", expected: "support#tone-of-voice" },
  { question: "Who publishes updates on the status page?", expected: "incidents#communication" },
  {
    question: "What goes into a post-incident review?",
    expected: "incidents#post-incident-review",
  },
  { question: "Can I connect my Shopify store without code?", expected: "product#integrations" },
  {
    question: "How do I export more than 100,000 rows of shipment history?",
    expected: "product#exports",
  },
];
