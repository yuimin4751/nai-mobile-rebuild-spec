import type { CostAssessment, CostInput, CostProfile } from "./types.js";

export const OPUS_FREE_SINGLE_V45: CostProfile = {
  id: "opus_free_single_v45:v1",
  freeResolutions: [
    [1024, 1024],
    [832, 1216],
    [1216, 832],
  ],
  maximumFreeSteps: 28,
  maximumFreeSamples: 1,
  freeOperations: ["generate"],
  modelId: "nai-diffusion-4-5-full",
};

export function assessCost(input: CostInput, profile: CostProfile | null): CostAssessment {
  if (!profile) {
    return {
      state: "unknown",
      requiresConfirmation: true,
      reasons: ["No versioned cost profile is available."],
    };
  }
  const reasons: string[] = [];
  const resolutionIsFree = profile.freeResolutions.some(
    ([width, height]) => width === input.width && height === input.height,
  );
  if (!resolutionIsFree) reasons.push("resolution_outside_profile");
  if (input.steps > profile.maximumFreeSteps) reasons.push("steps_outside_profile");
  if (input.nSamples > profile.maximumFreeSamples) reasons.push("sample_count_outside_profile");
  if (!profile.freeOperations.includes(input.operation)) reasons.push("operation_outside_profile");
  if (input.modelId && input.modelId !== profile.modelId) reasons.push("model_outside_profile");
  if (reasons.length > 0) {
    return { state: "paid_expected", requiresConfirmation: true, profileId: profile.id, reasons };
  }
  return { state: "free_expected", requiresConfirmation: false, profileId: profile.id, reasons: [] };
}

export function maySendGeneration(assessment: CostAssessment, userConfirmed: boolean): boolean {
  return !assessment.requiresConfirmation || userConfirmed;
}
