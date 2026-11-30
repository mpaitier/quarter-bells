import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PhaseSteps } from "../../src/game/phase-steps";
import { stepOf } from "../../src/game/steps";
import { renderWithTranslations } from "../render-with-translations";

describe("PhaseSteps", () => {
  it("marks the current step and the ones already done", () => {
    renderWithTranslations(<PhaseSteps current="dealing" />);

    const steps = within(
      screen.getByRole("list", { name: "Phases de l'épreuve" }),
    ).getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual([
      "Annonce",
      "Discussion",
      "Distribution",
      "Pose",
      "Résolution",
    ]);
    expect(steps[2]).toHaveAttribute("aria-current", "step");
    expect(steps[1]).toHaveClass("phase-steps__step--done");
    expect(steps[3]).not.toHaveClass("phase-steps__step--done");
  });
});

describe("stepOf", () => {
  it.each([
    ["announcing", "announcing"],
    ["discussion", "discussion"],
    ["placement", "placement"],
    ["succeeded", "resolution"],
    ["failed", "resolution"],
    ["runLost", "resolution"],
    ["chapterCompleted", undefined],
    ["completed", undefined],
    ["ended", undefined],
  ] as const)("puts %s in step %s", (phase, step) => {
    expect(stepOf(phase)).toBe(step);
  });
});
