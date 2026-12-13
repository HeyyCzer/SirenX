import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { mock } from "bun:test";

GlobalRegistrator.register();

// Sentry has no use in unit tests and pulls in Next.js internals.
mock.module("@sentry/nextjs", () => ({
	addBreadcrumb: mock(() => {}),
	captureException: mock(() => {}),
	captureMessage: mock(() => {}),
	getCurrentScope: () => ({ addAttachment: mock(() => {}) }),
}));

// SweetAlert2 renders real modals and imports CSS; tests drive it through this mock.
export const modalFire = mock(
	async (_options?: unknown): Promise<{ isConfirmed: boolean; value?: unknown }> => ({
		isConfirmed: false,
	}),
);
mock.module("@/utils/modal", () => ({ Modal: { fire: modalFire } }));

// Silence debug noise from xml-helpers / transformer.
console.debug = () => {};
