/**
 * Fills the database with demo data: 4 users, 2 projects, ~20 tasks, comments and activity.
 *   npm run seed
 * WARNING: deletes everything in the TaskFlow collections first.
 */
import { config } from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Activity, Comment, Project, Task, User } from "../lib/models";

config({ path: ".env.local" });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing. Copy .env.example to .env.local first.");

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n: number) => new Date(Date.now() + n * DAY);

async function main() {
  await mongoose.connect(uri!);
  console.log(`Seeding ${mongoose.connection.name}…`);

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Activity.deleteMany({}),
  ]);
  // Make sure unique indexes exist before inserting (they're normally built lazily).
  await Promise.all([User.syncIndexes(), Project.syncIndexes(), Task.syncIndexes()]);

  const passwordHash = await bcrypt.hash("password123", 10);
  const [ava, ben, chloe, dev] = await User.create([
    { name: "Ava Patel", email: "ava@taskflow.dev", passwordHash, role: "admin" },
    { name: "Ben Carter", email: "ben@taskflow.dev", passwordHash },
    { name: "Chloe Kim", email: "chloe@taskflow.dev", passwordHash },
    { name: "Dev Sharma", email: "dev@taskflow.dev", passwordHash },
  ]);

  const web = await Project.create({
    name: "Website redesign",
    key: "WEB",
    description: "New marketing site and sign-up flow for the spring launch.",
    color: "indigo",
    owner: ava._id,
    members: [ava._id, ben._id, chloe._id],
  });
  const app = await Project.create({
    name: "Mobile app",
    key: "APP",
    description: "First version of the iOS and Android app.",
    color: "emerald",
    owner: ben._id,
    members: [ben._id, dev._id, ava._id],
  });

  type Seed = [
    title: string,
    status: string,
    priority: string,
    assignee: mongoose.Types.ObjectId | null,
    due: number | null,
  ];
  const webTasks: Seed[] = [
    ["Design new homepage hero", "done", "high", chloe._id, -6],
    ["Write copy for pricing page", "review", "medium", ben._id, 2],
    ["Build sign-up form with validation", "in_progress", "high", ava._id, 3],
    ["Set up analytics events", "todo", "medium", ben._id, 7],
    ["Fix layout shift on mobile nav", "in_progress", "urgent", chloe._id, -1],
    ["Compress hero images", "done", "low", chloe._id, null],
    ["Add Open Graph images", "todo", "low", null, null],
    ["Accessibility audit", "todo", "high", ava._id, 10],
    ["Migrate blog posts", "review", "medium", ben._id, -2],
    ["Cookie banner", "todo", "medium", null, 14],
    ["404 page illustration", "done", "low", chloe._id, null],
    ["Load test the sign-up API", "todo", "urgent", ava._id, 1],
  ];
  const appTasks: Seed[] = [
    ["Push notification permissions", "in_progress", "high", dev._id, 4],
    ["Offline mode for task list", "todo", "medium", dev._id, 20],
    ["App store screenshots", "todo", "low", ava._id, 12],
    ["Crash on login with expired token", "review", "urgent", ben._id, 0],
    ["Dark mode", "done", "medium", dev._id, null],
    ["Onboarding screens", "in_progress", "medium", ben._id, 6],
  ];

  async function createTasks(project: typeof web, seeds: Seed[]) {
    const docs = seeds.map(([title, status, priority, assignee, due], i) => ({
      project: project._id,
      number: i + 1,
      title,
      status,
      priority,
      assignee,
      createdBy: project.owner,
      dueDate: due === null ? null : daysFromNow(due),
      completedAt: status === "done" ? daysFromNow(-Math.min(i, 6)) : null,
      description: `Part of ${project.name}. Replace this with the real details.`,
    }));
    const tasks = await Task.insertMany(docs);
    await Project.updateOne({ _id: project._id }, { taskCounter: seeds.length });
    return tasks;
  }

  const [webCreated, appCreated] = await Promise.all([createTasks(web, webTasks), createTasks(app, appTasks)]);

  await Comment.create([
    {
      task: webCreated[2]._id,
      project: web._id,
      author: ben._id,
      body: "Should we show password rules up front, or only on error?",
    },
    { task: webCreated[2]._id, project: web._id, author: ava._id, body: "Up front. Fewer failed submits." },
    {
      task: webCreated[4]._id,
      project: web._id,
      author: chloe._id,
      body: "Repro: iPhone SE, Safari, scroll quickly after load.",
    },
    {
      task: appCreated[3]._id,
      project: app._id,
      author: dev._id,
      body: "Looks like we don't refresh the token before the first request.",
    },
  ]);

  await Activity.create([
    { project: web._id, actor: chloe._id, message: "moved WEB-1 to Done", href: `/projects/${web._id}/tasks/1` },
    { project: web._id, actor: ben._id, message: "commented on WEB-3", href: `/projects/${web._id}/tasks/3` },
    { project: app._id, actor: dev._id, message: "commented on APP-4", href: `/projects/${app._id}/tasks/4` },
    { project: app._id, actor: ben._id, message: "moved APP-4 to In review", href: `/projects/${app._id}/tasks/4` },
  ]);

  console.log("Done. Log in as ava@taskflow.dev (admin), ben@, chloe@ or dev@taskflow.dev, all with password123.");
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
