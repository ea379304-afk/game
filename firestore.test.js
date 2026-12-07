const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function buildValidProfileCreatePayload(uid) {
  const now = new Date(Date.now() - 2000);
  return {
    userId: uid,
    playerName: "OperadorPro",
    avatarId: 2,
    xp: 350,
    silverCoins: 2000,
    gold: 150,
    kills: 12,
    deaths: 4,
    wins: 2,
    lastDailyCrateMs: 1700000000000,
    lastRenameMs: 0,
    updatedAtMs: Date.now() - 1000,
    equippedAgentCT: "ct_cobalt_breacher",
    equippedAgentTR: "tr_desert_shadow",
    equippedGloveCT: "glove_tactical_black",
    equippedGloveTR: "glove_tactical_black",
    equippedKnifeCT: "karambit",
    equippedKnifeTR: "butterfly",
    equippedLobbyWeaponCT: "m4a1",
    equippedLobbyWeaponTR: "akr",
    unlockedAgentIds: ["ct_cobalt_breacher"],
    unlockedGloveIds: ["glove_tactical_black"],
    unlockedKitIds: [],
    claimedRankIndices: [0],
    unlockedWeaponSkins: [
      { uid: "sk_akr_1", weaponId: "akr", skinId: 1, statTrack: true, statKills: 5 },
    ],
    equippedWeaponSkins: { CT: {}, TR: { akr: "sk_akr_1" } },
    matchPrefs: { side: "TR", mapId: "sandstone", gameMode: "defuse", teamSize: 5 },
    settings: { graphicsQuality: "high", targetFps: 90, shadowsEnabled: true },
    hudLayout: { joystick: { xPct: 14, yPct: 72, scale: 1.0, opacity: 0.82 } },
    elitePass: {
      xp: 250,
      unlockedPct: 50,
      claimedFree: [1],
      claimedPaid: [1],
      missions: { kills: 5, headshots: 2, matches: 1, wins: 1 },
      equippedAvatarKey: "avatar_raven_silver",
      unlockedAvatarIds: ["avatar_raven_silver"],
    },
    createdAt: now,
    updatedAt: now,
  };
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated user cannot read, list, create, or update profiles", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(unauthDb.collection("users").get());
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).set(buildValidProfileCreatePayload(ALICE_UID))
  );
});

test("Authenticated owner can create, get, and partially update own profile matching Kotlin fields", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const payload = buildValidProfileCreatePayload(ALICE_UID);

  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).set(payload));
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).get());

  // Partial update mirroring CloudSaveRepository.saveUserProfileFromJson update branch
  const updatePayload = {
    playerName: "SniperRaven",
    xp: 600,
    silverCoins: 2450,
    gold: 175,
    equippedLobbyWeaponTR: "awm",
    settings: { graphicsQuality: "high", targetFps: 120 },
    elitePass: {
      xp: 500,
      unlockedPct: 100,
      claimedFree: [1, 2],
      claimedPaid: [1, 2],
      missions: { kills: 12, headshots: 4, matches: 2, wins: 1 },
      equippedAvatarKey: "avatar_cyber_oni",
      unlockedAvatarIds: ["avatar_raven_silver", "avatar_cyber_oni"],
    },
    updatedAtMs: Date.now(),
    updatedAt: new Date(Date.now() - 500),
  };
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).update(updatePayload));
});

test("Authenticated user cannot read, list, create, update, or delete another user's profile", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await context.firestore().collection("users").doc(BOB_UID).set(buildValidProfileCreatePayload(BOB_UID));
  });

  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  await assertFails(aliceDb.collection("users").doc(BOB_UID).get());
  await assertFails(aliceDb.collection("users").get());
  await assertFails(aliceDb.collection("users").doc(BOB_UID).set(buildValidProfileCreatePayload(BOB_UID)));
  await assertFails(aliceDb.collection("users").doc(BOB_UID).update({ xp: 999999, updatedAt: new Date(Date.now() - 500) }));
  await assertFails(aliceDb.collection("users").doc(BOB_UID).delete());
});

test("Security rules reject @DocumentId injection, immutable field tampering, ghost fields, and invalid bounds", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const base = buildValidProfileCreatePayload(ALICE_UID);

  // Ghost / @DocumentId field rejected on create
  await assertFails(
    aliceDb.collection("users").doc("new_doc_test").set({ ...buildValidProfileCreatePayload("new_doc_test") })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).set({ ...base, id: ALICE_UID })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).set({ ...base, isAdmin: true })
  );
  // Negative coins rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).set({ ...base, gold: -50 })
  );
  // Future timestamp rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).set({ ...base, createdAt: new Date(Date.now() + 60000) })
  );

  // Create valid doc first, then verify immutable fields cannot change on update
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).set(base));
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      userId: BOB_UID,
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      createdAt: new Date(Date.now() - 500),
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      elitePass: "invalid_string",
      updatedAt: new Date(Date.now() - 500),
    })
  );
});
