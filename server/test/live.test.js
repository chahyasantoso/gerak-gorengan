// web/shared/live.js: how the pages ask for news.
import { describe, expect, it } from "vitest";
import { oneAtATime } from "../../web/shared/live.js";

describe("asking for news", () => {
  it("asks once more after a burst, not once for each", async () => {
    const answers = [];
    const ask = oneAtATime(() => new Promise((answer) => answers.push(answer)));
    const asked = [ask(), ask(), ask()];
    expect(answers).toHaveLength(1);
    answers[0]();
    await new Promise(setImmediate);
    expect(answers).toHaveLength(2);
    answers[1]();
    await Promise.all(asked);
    expect(answers).toHaveLength(2);
    ask();
    expect(answers).toHaveLength(3);
  });
});
