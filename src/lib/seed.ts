import { StaffMember } from "./types";

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: "staff-1",
    name: "Dr. Elena Vance",
    role: "Chief Executive Officer",
    department: "Executive Leadership",
    photoUrl: "",
    biography:
      "Elena founded BrainwealthInvention with a vision to bridge applied research and practical, everyday innovation. With over 14 years leading technology ventures, she guides the company's long-term strategy and culture.",
    responsibilities: [
      "Defines BrainwealthInvention's strategic roadmap and company vision",
      "Leads executive partnerships and investor relations",
      "Champions cross-team innovation and ethical product standards",
    ],
    createdAt: "2026-01-10T09:00:00.000Z",
    updatedAt: "2026-01-10T09:00:00.000Z",
  },
  {
    id: "staff-2",
    name: "Marcus Chen",
    role: "Lead Systems Architect",
    department: "Engineering",
    photoUrl: "",
    biography:
      "Marcus specializes in distributed systems and resilient cloud infrastructure. Before joining BrainwealthInvention, he architected high-throughput platforms serving millions of daily users.",
    responsibilities: [
      "Designs scalable backend architecture and core platform APIs",
      "Mentors engineering teams on security, reliability, and code quality",
      "Oversees cloud deployment pipelines and system performance",
    ],
    createdAt: "2026-01-12T10:30:00.000Z",
    updatedAt: "2026-01-12T10:30:00.000Z",
  },
  {
    id: "staff-3",
    name: "Amara Okafor",
    role: "Head of Product Design",
    department: "Design & UX",
    photoUrl: "",
    biography:
      "Amara is a human-centered designer passionate about turning complex workflows into intuitive, accessible digital experiences that feel effortless on every screen.",
    responsibilities: [
      "Leads user research, wireframing, and the BrainwealthInvention design system",
      "Ensures every product is responsive and accessible across all devices",
      "Collaborates closely with engineering from prototype to launch",
    ],
    createdAt: "2026-01-15T14:00:00.000Z",
    updatedAt: "2026-01-15T14:00:00.000Z",
  },
  {
    id: "staff-4",
    name: "David Morales",
    role: "Operations & People Manager",
    department: "Operations",
    photoUrl: "",
    biography:
      "David keeps BrainwealthInvention running smoothly behind the scenes, coordinating team operations, onboarding, and client delivery milestones.",
    responsibilities: [
      "Manages day-to-day company operations and resource planning",
      "Coordinates talent onboarding and internal team workflows",
      "Tracks project timelines and client satisfaction metrics",
    ],
    createdAt: "2026-01-18T11:15:00.000Z",
    updatedAt: "2026-01-18T11:15:00.000Z",
  },
];
