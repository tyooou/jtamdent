import { vi } from "vitest";
import { buildDataset } from "./fixtures";
import { createFakeSanity } from "./fakeSanity";

// Shared between vi.mock factories (hoisted) and the tests.
export const sanity = createFakeSanity(buildDataset() as never);

export const sendMail = vi.fn<(options: Record<string, unknown>) => Promise<{ messageId: string }>>(async () => ({ messageId: "test" }));
