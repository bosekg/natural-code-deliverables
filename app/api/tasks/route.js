import { kv } from "@vercel/kv";

// Same client-side gate passwords, checked here too so the API itself
// isn't wide open to anyone who finds the URL.
const PASSWORDS = ["o4kkmQaSvqCU9U", "cjGOg#%Z9@VDZH"];

const DEFAULT_TASKS = [
  { id: 1, title: "Finish origin story carousel — final slide copy from fill-in prompts", owner: "david", group: "Pinned IG Section" },
  { id: 2, title: "Gather before/after assets + client context for testimonials carousel", owner: "david", group: "Pinned IG Section" },
  { id: 3, title: "Write testimonials carousel copy once assets are in", owner: "gabriel", group: "Pinned IG Section" },
  { id: 4, title: "Adapt origin story into video-version script", owner: "gabriel", group: "Pinned IG Section" },
  { id: 5, title: "Draft Foundation tier offer copy (compliance elements incl.)", owner: "gabriel", group: "Natural Crew Offer" },
  { id: 6, title: "Draft Advanced tier offer copy — lead / Most Chosen framing", owner: "gabriel", group: "Natural Crew Offer" },
  { id: 7, title: "Draft Elite tier offer copy — scope direct-access language", owner: "gabriel", group: "Natural Crew Offer" },
  { id: 8, title: "Write call scripts for sales / close process", owner: "gabriel", group: "Sales System" },
  { id: 9, title: "Plan English-language content for weeks 1–4 of the transition roadmap", owner: "gabriel", group: "Market Transition" },
  { id: 10, title: "Outline YouTube launch content (~6 weeks out)", owner: "david", group: "Market Transition" },
  { id: 11, title: "Plan content around competition milestone (~2 months out)", owner: "david", group: "Market Transition" },
];

const TASKS_KEY = "ops-board:tasks";

export async function GET() {
  let tasks = await kv.get(TASKS_KEY);
  if (!tasks) {
    tasks = DEFAULT_TASKS;
    await kv.set(TASKS_KEY, tasks);
  }
  return Response.json({ tasks });
}

export async function POST(request) {
  const auth = request.headers.get("x-auth");
  if (!PASSWORDS.includes(auth)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = await request.json();

  // Special action: reset to the default deliverable list.
  if (body.action === "reset") {
    await kv.set(TASKS_KEY, DEFAULT_TASKS);
    return Response.json({ tasks: DEFAULT_TASKS });
  }

  if (!Array.isArray(body.tasks)) {
    return new Response("Bad request", { status: 400 });
  }

  await kv.set(TASKS_KEY, body.tasks);
  return Response.json({ tasks: body.tasks });
}
