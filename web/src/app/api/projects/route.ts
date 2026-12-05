import { getStore } from "@/lib/store";
import { createProjectSchema, handle, HttpError, json, publicMember, readBody } from "@/lib/api";
import { formatCode, hashKey, memberColor, newId, newProjectCode } from "@/lib/codes";
import type { Project, StoredMember } from "@/lib/types";

/** Start a project. The device that creates it becomes its owner and first member. */
export const POST = handle(async (req: Request) => {
  const body = await readBody(req, createProjectSchema);
  const store = getStore();
  const now = new Date().toISOString();
  const owner: StoredMember = {
    id: newId(),
    name: body.displayName,
    color: memberColor(0),
    joinedAt: now,
    keyHash: hashKey(body.deviceKey),
    pushToken: body.pushToken ?? null,
    webPush: body.webPush ?? null,
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const project: Project = {
      code: newProjectCode(),
      name: body.name,
      startDate: body.startDate,
      endDate: body.endDate,
      ownerId: owner.id,
      createdAt: now,
    };
    if (await store.createProject(project)) {
      await store.putMember(project.code, owner);
      return json({ project, displayCode: formatCode(project.code), me: publicMember(owner) }, 201);
    }
  }
  throw new HttpError(503, "Couldn't create a project code, try again");
});
