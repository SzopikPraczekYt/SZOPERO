const { app, safeStorage } = require("electron");
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const config = require("./supabase-config.cjs");

const sessionFile = path.join(app.getPath("userData"), "supabase-session.dat");

const storage = {
  async getItem() {
    try {
      if (!fs.existsSync(sessionFile)) return null;
      if (!safeStorage.isEncryptionAvailable()) return null;

      const encrypted = await fs.promises.readFile(sessionFile);
      return safeStorage.decryptString(encrypted);
    } catch (error) {
      console.error("Nie udało się odczytać sesji.");
      return null;
    }
  },

  async setItem(_key, value) {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error("Szyfrowanie sesji nie jest dostępne.");
    }

    const encrypted = safeStorage.encryptString(value);
    await fs.promises.writeFile(sessionFile, encrypted);
  },

  async removeItem() {
    try {
      await fs.promises.unlink(sessionFile);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
};

const supabase = createClient(config.url, config.key, {
  auth: {
    storage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: "pkce"
  }
});

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email || "",
    createdAt: user.created_at || null
  };
}

async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;

  return {
    success: true,
    user: publicUser(data.user)
  };
}

async function register(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password
  });

  if (error) throw error;

  return {
    success: true,
    needsConfirmation: !data.session,
    user: publicUser(data.user)
  };
}

async function resendConfirmation(email) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email
  });

  if (error) throw error;
  return { success: true };
}

async function logout() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
  return { success: true };
}

async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  return {
    loggedIn: !!data.session,
    user: publicUser(data.session?.user)
  };
}

module.exports = {
  login,
  register,
  logout,
  getSession
};
