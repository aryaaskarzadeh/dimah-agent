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
