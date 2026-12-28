import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AccountUser, signIn, signUp } from "../account";
import { AppError, describeError, userError } from "../errors";
import ErrorNotice from "../components/ErrorNotice";
import { T } from "../theme";

interface Props {
  user: AccountUser | null;
  // Called after a successful sign-in; App syncs the profile with the account.
  onSignedIn: (user: AccountUser) => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onBack: () => void;
}

const MIN_PASSWORD = 6; // Supabase's default minimum

export default function AccountScreen({ user, onSignedIn, onSignOut, onDeleteAccount, onBack }: Props) {
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Deleting is permanent, so it takes a second, clearly worded tap.
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function submit() {
    const where = mode === "signIn" ? "Sign in" : "Create account";
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError(userError("Enter your email and a password.", where));
      return;
    }
    if (mode === "signUp" && password.length < MIN_PASSWORD) {
      setError(userError(`Password must be at least ${MIN_PASSWORD} characters.`, where));
      return;
    }
    setBusy(true);
    try {
      if (mode === "signIn") {
        await onSignedIn(await signIn(email, password));
      } else {
        const created = await signUp(email, password);
        if (created) {
          await onSignedIn(created);
        } else {
          setNotice("Account created. Open the link we emailed you, then sign in here.");
          setMode("signIn");
        }
      }
      setPassword("");
    } catch (e) {
      setError(await describeError(e, where));
    } finally {
      setBusy(false);
    }
  }

  async function signOutPressed() {
    setBusy(true);
    setError(null);
    try {
      await onSignOut();
    } catch (e) {
      setError(await describeError(e, "Sign out"));
    } finally {
      setBusy(false);
    }
  }

  async function deletePressed() {
    setBusy(true);
    setError(null);
    try {
      await onDeleteAccount();
      setConfirmingDelete(false);
      setNotice("Your account and its saved progress were deleted.");
    } catch (e) {
      setError(await describeError(e, "Delete account"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={s.root} contentContainerStyle={{ padding: 20, paddingTop: 56 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}>
        <Text style={{ color: T.textDim, marginBottom: 8 }}>← Home</Text>
      </Pressable>
      <Text style={s.h1}>Account</Text>

      {user ? (
        <>
          <Text style={s.sub}>Your progress is saved to your account and follows you to any device you sign in on.</Text>
          <View style={s.card}>
            <Text style={s.label}>Signed in as</Text>
            <Text style={s.email}>{user.email}</Text>
          </View>
          <Pressable style={[s.secondaryBtn, busy && { opacity: 0.6 }]} onPress={signOutPressed} disabled={busy}>
            <Text style={s.secondaryBtnText}>Sign out</Text>
          </Pressable>

          {confirmingDelete ? (
            <View style={[s.card, { marginTop: 24 }]}>
              <Text style={s.deleteWarning}>
                This permanently deletes your account and the progress saved to it. It can't be undone.
              </Text>
              <Pressable style={[s.deleteBtn, busy && { opacity: 0.6 }]} onPress={deletePressed} disabled={busy}>
                <Text style={s.deleteBtnText}>Yes, delete my account</Text>
              </Pressable>
              <Pressable style={s.cancelBtn} onPress={() => setConfirmingDelete(false)} disabled={busy}>
                <Text style={{ color: T.textDim, fontSize: 14 }}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={s.cancelBtn} onPress={() => setConfirmingDelete(true)} disabled={busy}>
              <Text style={s.deleteLink}>Delete account</Text>
            </Pressable>
          )}
          <ErrorNotice error={error} />
        </>
      ) : (
        <>
          <Text style={s.sub}>
            {mode === "signIn"
              ? "Sign in to save your progress to your account."
              : "Create an account. Your progress on this device moves into it."}
          </Text>

          <View style={s.card}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={s.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={T.textFaint}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
            />
            <Text style={[s.label, { marginTop: 12 }]}>Password</Text>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={setPassword}
              placeholder={mode === "signUp" ? `At least ${MIN_PASSWORD} characters` : "Password"}
              placeholderTextColor={T.textFaint}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textContentType={mode === "signUp" ? "newPassword" : "password"}
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              onSubmitEditing={submit}
            />
          </View>

          <ErrorNotice error={error} />
          {notice && <Text style={s.notice}>{notice}</Text>}

          <Pressable style={[s.primaryBtn, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={T.bg} />
            ) : (
              <Text style={s.primaryBtnText}>{mode === "signIn" ? "Sign in" : "Create account"}</Text>
            )}
          </Pressable>

          <Pressable
            style={{ marginTop: 16, alignItems: "center" }}
            onPress={() => {
              setMode(mode === "signIn" ? "signUp" : "signIn");
              setError(null);
              setNotice(null);
            }}
            disabled={busy}
          >
            <Text style={{ color: T.accent, fontSize: 14 }}>
              {mode === "signIn" ? "New here? Create an account" : "Already have an account? Sign in"}
            </Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.bg },
  h1: { color: T.text, fontSize: 26, fontWeight: "600" },
  sub: { color: T.textDim, fontSize: 13, marginTop: 4, marginBottom: 16, lineHeight: 19 },
  card: { backgroundColor: T.surface, borderWidth: 1, borderColor: T.border, borderRadius: 12, padding: 14 },
  label: { color: T.textFaint, fontSize: 11, marginBottom: 6 },
  email: { color: T.text, fontSize: 16, fontWeight: "600" },
  input: {
    backgroundColor: T.surfaceRaised,
    borderColor: T.border,
    borderWidth: 1,
    borderRadius: 8,
    color: T.text,
    fontSize: 15,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  notice: { color: T.green, fontSize: 13, marginTop: 12, lineHeight: 19 },
  primaryBtn: {
    backgroundColor: T.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 16,
  },
  primaryBtnText: { color: T.bg, fontWeight: "600", fontSize: 15 },
  secondaryBtn: {
    borderColor: T.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 16,
  },
  secondaryBtnText: { color: T.text, fontWeight: "600", fontSize: 15 },
  deleteLink: { color: T.red, fontSize: 14 },
  deleteWarning: { color: T.text, fontSize: 14, lineHeight: 20 },
  deleteBtn: {
    backgroundColor: T.red,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 14,
  },
  deleteBtnText: { color: T.bg, fontWeight: "600", fontSize: 15 },
  cancelBtn: { alignItems: "center", paddingVertical: 12, marginTop: 8 },
});
