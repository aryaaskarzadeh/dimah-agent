import { jsonSchema } from "ai";
import { describe, expect, it } from "vitest";
import { filterTools, wrapPrepareStep } from "./tools";

const schema = jsonSchema({ type: "object", properties: {} });

describe("filterTools", () => {
  it("drops tools the allow-list does not name", () => {
    const tools = filterTools(
      {
        search_code: { description: "search", inputSchema: schema },
        create_issue: { description: "create", inputSchema: schema },
      },
      ["search_code"],
    );
    expect(Object.keys(tools)).toEqual(["search_code"]);
  });
});

describe("wrapPrepareStep", () => {
  it("does not force a tool outside the effective allow-list", async () => {
    const prepareStep = wrapPrepareStep(["search_code"], () => ({
      toolChoice: { type: "tool", toolName: "create_issue" },
    }));
    expect(await prepareStep({} as never)).toEqual({
      activeTools: ["search_code"],
      toolChoice: "none",
    });
  });

  it("removes a tool prepareStep tried to turn back on", async () => {
    const prepareStep = wrapPrepareStep(["search_code"], () => ({
      activeTools: ["search_code", "create_issue"],
    }));
    const next = await prepareStep({
      activeTools: ["search_code"],
    } as never);
    expect(next?.activeTools).toEqual(["search_code"]);
  });
});
