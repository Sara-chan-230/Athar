import type { CommunityPost } from "../types/community";

const volunteering = "/images/volunteering.jpg";
const education = "/images/education.jpg";
const health = "/images/health.jpg";
const life = "/images/life.jpg";
const hands = encodeURI("/images/help and assistance.jpg");

/** Local sample clip so video playback works without an external host. */
const sampleClip = "/videos/field-note-a.mp4";

const desk = { name: "Athar Team", role: "Official desk" };
const field = { name: "Athar Coordination", role: "Field office" };

/**
 * Prototype journal entries for the public community feed.
 * Activity notes only — no invented impact totals and no fictional testimonials.
 * Drafts stay in this file so the service can prove they never reach the page.
 */
export const MOCK_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "desk-open",
    title: "The community desk is now open",
    content:
      "This page is Athar’s official journal. The administration publishes campaign movements, volunteer days, and notes from the coordination desk here. Visitors can read every published update. Only signed-in members can leave a like.",
    category: "announcements",
    mediaType: "text",
    media: [],
    mediaAlts: [],
    videoPoster: null,
    author: desk,
    publishedAt: "2026-12-09T09:30:00.000Z",
    likesCount: 24,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "tangier-parcels",
    title: "Winter parcels are being prepared in Tangier",
    content:
      "The northern coordination point opened this week for the household parcel drive. Volunteers are grouping food staples and warm layers by neighborhood so each handover stays orderly. This note records the work underway. It is not a delivery tally.",
    category: "campaign_updates",
    mediaType: "image",
    media: [volunteering],
    mediaAlts: [
      "Athar volunteer in a purple shirt handing an aid parcel to a smiling child",
    ],
    videoPoster: null,
    author: field,
    publishedAt: "2026-12-08T11:00:00.000Z",
    likesCount: 41,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "marrakech-kits",
    title: "A Saturday spent sorting school kits",
    content:
      "In Marrakech, volunteers laid out notebooks, reading lamps, and coats for the Al Haouz classroom effort. The photographs show the packing tables on that Saturday — a record of the day, not a count of what has already reached students.",
    category: "volunteer_activities",
    mediaType: "gallery",
    media: [education, volunteering, life, hands],
    mediaAlts: [
      "Student writing in a classroom notebook",
      "Volunteer handing an aid parcel to a child",
      "Seedling growing in dark soil",
      "Two hands reaching toward each other in warm light",
    ],
    videoPoster: null,
    author: field,
    publishedAt: "2026-12-06T16:20:00.000Z",
    likesCount: 33,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "orientation-evening",
    title: "An evening gathering for new volunteers",
    content:
      "The coordination desk hosted an orientation evening for people joining upcoming field days. The player below uses a placeholder clip so the video layout can be reviewed. It is not footage from the gathering.",
    category: "events",
    mediaType: "video",
    media: [sampleClip],
    mediaAlts: ["Placeholder video for the volunteer orientation layout"],
    videoPoster: health,
    author: desk,
    publishedAt: "2026-12-04T18:00:00.000Z",
    likesCount: 17,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "reading-circle",
    title: "A reading circle kept its afternoon",
    content:
      "Mentors in the High Atlas held their usual afternoon reading circle and stayed with the students through the session. The desk is sharing the moment as a field story, without turning it into a quotation or a performance figure.",
    category: "success_stories",
    mediaType: "text",
    media: [],
    mediaAlts: [],
    videoPoster: null,
    author: field,
    publishedAt: "2026-12-03T15:10:00.000Z",
    likesCount: 29,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "agadir-lines",
    title: "Irrigation lines go out with the Agadir crew",
    content:
      "The Souss volunteer crew spent the weekend laying drip lines beside community plots. The update confirms that the work day took place. It does not estimate how many households the lines will serve.",
    category: "campaign_updates",
    mediaType: "image",
    media: [life],
    mediaAlts: ["Green seedling growing in dark soil with a soft purple glow"],
    videoPoster: null,
    author: field,
    publishedAt: "2026-12-01T10:40:00.000Z",
    likesCount: 22,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "fes-clinic",
    title: "Clinic day support in Fès",
    content:
      "Helpers joined local physicians for a weekend clinic: greeting families, sorting supplies, and keeping the waiting area calm. The desk is recording the participation, not clinical results.",
    category: "volunteer_activities",
    mediaType: "image",
    media: [health],
    mediaAlts: ["A doctor comforting a young child in a hospital ward"],
    videoPoster: null,
    author: field,
    publishedAt: "2026-11-28T09:15:00.000Z",
    likesCount: 36,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "open-hours",
    title: "Open hours at the coordination room",
    content:
      "Neighbors stopped by the coordination room to ask about upcoming volunteer days and how a campaign moves from a field request to a published page. These frames are from the room during open hours.",
    category: "events",
    mediaType: "gallery",
    media: [hands, education, volunteering],
    mediaAlts: [
      "Two hands reaching toward each other in warm light",
      "Student writing in a classroom notebook",
      "Volunteer handing an aid parcel to a child",
    ],
    videoPoster: null,
    author: desk,
    publishedAt: "2026-11-25T17:45:00.000Z",
    likesCount: 14,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "how-we-publish",
    title: "How an update reaches this page",
    content:
      "Posts are written inside the Athar administration and appear here only after they are marked published. The public journal does not accept new posts, edits, or uploads from visitors. Likes are the only response on the page, and they require an account.",
    category: "announcements",
    mediaType: "text",
    media: [],
    mediaAlts: [],
    videoPoster: null,
    author: desk,
    publishedAt: "2026-11-22T08:00:00.000Z",
    likesCount: 19,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "dakhla-lanterns",
    title: "Lantern kits are staged for the southern route",
    content:
      "Solar lanterns and emergency packs are being staged for the route toward Dakhla. Dispatch timing depends on the field team. This is a logistics note, not a delivery report.",
    category: "campaign_updates",
    mediaType: "image",
    media: [hands],
    mediaAlts: ["Two hands reaching toward each other against warm sunlight"],
    videoPoster: null,
    author: field,
    publishedAt: "2026-11-18T12:30:00.000Z",
    likesCount: 27,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "kits-ready",
    title: "School kits leave the packing table",
    content:
      "Packed kits were sealed and labeled by classroom group before travel toward the mountain schools. The photographs show the finished bundles. They are not presented as a verified count of students reached.",
    category: "success_stories",
    mediaType: "gallery",
    media: [education, life, hands, health],
    mediaAlts: [
      "Student writing thoughtfully in a notebook",
      "A seedling in dark soil",
      "Hands reaching toward each other in warm light",
      "A clinician with a child in a ward",
    ],
    videoPoster: null,
    author: field,
    publishedAt: "2026-11-14T13:05:00.000Z",
    likesCount: 31,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "morning-dispatch",
    title: "Morning dispatch, before the road",
    content:
      "Volunteers gathered at first light before a distribution run. The player uses another placeholder video so playback controls can be tested before real field footage is attached.",
    category: "events",
    mediaType: "video",
    media: [sampleClip],
    mediaAlts: ["Placeholder video for the morning dispatch layout"],
    videoPoster: volunteering,
    author: field,
    publishedAt: "2026-11-10T06:50:00.000Z",
    likesCount: 12,
    isLikedByCurrentUser: false,
    status: "published",
  },
  {
    id: "internal-draft",
    title: "Draft: unpublished coordination note",
    content:
      "This draft is stored with the mock journal so the feed can prove unpublished posts stay hidden. It must never appear on the public community page.",
    category: "announcements",
    mediaType: "text",
    media: [],
    mediaAlts: [],
    videoPoster: null,
    author: desk,
    publishedAt: "2026-12-10T08:00:00.000Z",
    likesCount: 0,
    isLikedByCurrentUser: false,
    status: "draft",
  },
];
