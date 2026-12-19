import crypto from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { buildBarberExecutionBlueprint } from "@/lib/recommender";
import { ShareCardActionSchema } from "@/lib/validators";
import { BarberCard, type IBarberExecutionBlueprint } from "@/models/BarberCard";

export interface PublicSharedBarberCard {
  title: string;
  hairstyleName: string;
  beardStyleName?: string;
  faceShapeEstimate?: string;
  hairCharacteristics?: string;
  maintenanceLevel?: string;
  topStyle: string;
  topLength: string;
  sideStyle: string;
  fadeType: string;
  backStyle: string;
  beardDetails?: string;
  stylingInstructions: string;
  barberNotes?: string;
  hairColorTone?: string;
  barberBlueprint?: IBarberExecutionBlueprint;
  catalogueReferenceImageUrl: string;
  sharedAt?: string;
}

export interface BarberShareDeps {
  getUser: () => Promise<{ id: string } | null>;
  ensureDb: () => Promise<void>;
  updateCardShare: (
    cardId: string,
    userId: string,
    update: { shareToken?: string | null; isPublicShared: boolean; sharedAt?: Date | null }
  ) => Promise<{ id: string; shareToken?: string; isPublicShared: boolean } | null>;
  findPublicByToken: (shareToken: string) => Promise<PublicSharedBarberCard | null>;
}

/**
 * Ensures public shared card references ONLY curated static catalogue SVGs/images
 * and NEVER leaks user-private routes (`/api/images/...`), inline selfies, emails, or IDs.
 */
export function sanitizePublicCardImageUrl(url?: string | null): string {
  if (url && url.startsWith("/images/")) {
    return url;
  }
  return "/images/placeholders/men-hair-placeholder.svg";
}

function defaultDeps(): BarberShareDeps {
  return {
    getUser: async () => {
      const { getCurrentUser } = await import("@/lib/auth");
      const u = await getCurrentUser();
      return u ? { id: u.id } : null;
    },
    ensureDb: async () => {
      await connectDB();
    },
    updateCardShare: async (cardId, userId, update) => {
      if (!mongoose.Types.ObjectId.isValid(cardId)) return null;
      const setPayload: Record<string, unknown> = { isPublicShared: update.isPublicShared };
      const unsetPayload: Record<string, unknown> = {};
      if (update.shareToken === null) {
        unsetPayload.shareToken = "";
        unsetPayload.sharedAt = "";
      } else if (update.shareToken) {
        setPayload.shareToken = update.shareToken;
        setPayload.sharedAt = update.sharedAt ?? new Date();
      }
      const queryUpdate: Record<string, unknown> = { $set: setPayload };
      if (Object.keys(unsetPayload).length > 0) {
        queryUpdate.$unset = unsetPayload;
      }
      const updated = await BarberCard.findOneAndUpdate(
        { _id: cardId, userId },
        queryUpdate,
        { new: true }
      ).lean();
      if (!updated) return null;
      return {
        id: updated._id.toString(),
        shareToken: updated.shareToken,
        isPublicShared: Boolean(updated.isPublicShared),
      };
    },
    findPublicByToken: async (shareToken) => {
      const card = await BarberCard.findOne({
        shareToken,
        isPublicShared: true,
      })
        .select(
          "title hairstyleName beardStyleName faceShapeEstimate hairCharacteristics maintenanceLevel topStyle topLength sideStyle fadeType backStyle beardDetails stylingInstructions barberNotes hairColorTone barberBlueprint referenceImageUrl sharedAt"
        )
        .lean();
      if (!card) return null;
      const blueprint =
        card.barberBlueprint?.readThisToBarber
          ? card.barberBlueprint
          : buildBarberExecutionBlueprint(
              {
                name: card.hairstyleName,
                barberSpec: {
                  topStyle: card.topStyle,
                  topLength: card.topLength,
                  sideStyle: card.sideStyle,
                  fadeType: card.fadeType,
                  backStyle: card.backStyle,
                  beardDetails: card.beardDetails,
                  stylingInstructions: card.stylingInstructions,
                },
              },
              {
                beardName: card.beardStyleName,
                beardDetails: card.beardDetails,
                faceShape: card.faceShapeEstimate,
                customNotes: card.barberNotes,
              }
            );
      return {
        title: card.title || card.hairstyleName,
        hairstyleName: card.hairstyleName,
        beardStyleName: card.beardStyleName,
        faceShapeEstimate: card.faceShapeEstimate,
        hairCharacteristics: card.hairCharacteristics,
        maintenanceLevel: card.maintenanceLevel,
        topStyle: card.topStyle,
        topLength: card.topLength,
        sideStyle: card.sideStyle,
        fadeType: card.fadeType,
        backStyle: card.backStyle,
        beardDetails: card.beardDetails,
        stylingInstructions: card.stylingInstructions,
        barberNotes: card.barberNotes,
        hairColorTone: card.hairColorTone,
        barberBlueprint: blueprint,
        catalogueReferenceImageUrl: sanitizePublicCardImageUrl(card.referenceImageUrl),
        sharedAt: card.sharedAt ? new Date(card.sharedAt).toISOString() : undefined,
      };
    },
  };
}

export async function executeBarberCardShare(
  cardId: string,
  rawBody: unknown,
  customDeps?: Partial<BarberShareDeps>
) {
  const deps = { ...defaultDeps(), ...customDeps };
  const authUser = await deps.getUser();
  if (!authUser) {
    return { status: 401, body: { error: "Please log in.", code: "UNAUTHORIZED" } };
  }

  const parsed = ShareCardActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: { error: "Invalid share action.", code: "VALIDATION_ERROR" },
    };
  }

  await deps.ensureDb();
  const action = parsed.data.action;

  if (action === "revoke") {
    const revoked = await deps.updateCardShare(cardId, authUser.id, {
      shareToken: null,
      isPublicShared: false,
      sharedAt: null,
    });
    if (!revoked) {
      return { status: 404, body: { error: "Barber card not found.", code: "NOT_FOUND" } };
    }
    return {
      status: 200,
      body: {
        id: revoked.id,
        isPublicShared: false,
        shareToken: null,
        sharePath: null,
      },
    };
  }

  const token = crypto.randomBytes(16).toString("base64url");
  const updated = await deps.updateCardShare(cardId, authUser.id, {
    shareToken: token,
    isPublicShared: true,
    sharedAt: new Date(),
  });
  if (!updated) {
    return { status: 404, body: { error: "Barber card not found.", code: "NOT_FOUND" } };
  }
  return {
    status: 200,
    body: {
      id: updated.id,
      isPublicShared: true,
      shareToken: updated.shareToken,
      sharePath: `/card/${updated.shareToken}`,
    },
  };
}

export async function executePublicSharedCardLookup(
  shareToken: string,
  customDeps?: Partial<BarberShareDeps>
) {
  const deps = { ...defaultDeps(), ...customDeps };
  if (!shareToken || shareToken.length < 12 || shareToken.length > 64) {
    return { status: 404, body: { error: "Shared consultation card not found.", code: "NOT_FOUND" } };
  }
  await deps.ensureDb();
  const card = await deps.findPublicByToken(shareToken);
  if (!card) {
    return { status: 404, body: { error: "Shared consultation card not found or revoked.", code: "NOT_FOUND" } };
  }
  return { status: 200, body: { card } };
}
