"use client";

import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header";
import AddMemberForm from "../components/AddMemberForm";
import FamilyTree from "../components/FamilyTree";
import FamilyGraph from "../components/FamilyGraph";
import HomePage from "../components/HomePage";
import PostsPage from "../components/PostsPage";
import MessagesPage from "../components/MessagesPage";

import {
  FamilyDataV2,
  createEmptyFamilyData,
  sanitizeData,
  migrateLegacy,
  validateData,
  exportBackup,
  parseBackup,
} from "../utils/genealogyEngineV2";

// ONE place where the family is saved in the browser
const STORAGE_KEY = "namvamsam_family_v2";

export default function Home() {
  const [data, setData] = useState<FamilyDataV2>(createEmptyFamilyData());
  const [loaded, setLoaded] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [activeTab, setActiveTab] = useState("family");

  const [loadNotice, setLoadNotice] = useState<string[]>([]);
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [undoData, setUndoData] = useState<FamilyDataV2 | null>(null);

  // ---- load once --------------------------------------------------
  useEffect(() => {
    const load = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const result = sanitizeData(JSON.parse(saved));
          setData(result.data);
          setLoadNotice(result.issues);
        } else {
          // first run after the upgrade: convert the OLD saved data once
          const oldMembers = localStorage.getItem("members");
          const oldRelationships = localStorage.getItem("relationships");
          if (oldMembers && oldMembers !== "[]") {
            setData(
              migrateLegacy(
                JSON.parse(oldMembers),
                oldRelationships ? JSON.parse(oldRelationships) : []
              )
            );
          }
        }
      } catch {
        // damaged or blocked storage: just start empty
      }
      setLoaded(true);
    };

    // run right after the first paint (browser storage does not exist on the server)
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);

  // ---- check the data BEFORE every save -----------------------------
  const problems = useMemo(
    () => validateData(data).filter((i) => i.severity === "error"),
    [data]
  );

  useEffect(() => {
    if (!loaded) return;
    if (problems.length > 0) return; // never overwrite good saved data with bad data
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or blocked: ignore
    }
  }, [data, loaded, problems]);

  const memberCount = data.persons.length;
  const relationCount = data.parentLinks.length + data.spouseLinks.length;

  const navClass = (tab: string) =>
    activeTab === tab ? "text-blue-600 font-bold" : "text-gray-500";

  // ---- backup / restore ---------------------------------------------
  function handleDownloadBackup() {
    try {
      const text = exportBackup(data);
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `namvamsam-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupMsg({ ok: true, text: `Backup of ${memberCount} members downloaded.` });
    } catch {
      setBackupMsg({ ok: false, text: "Could not create the backup file." });
    }
  }

  function handleRestoreFile(file: File) {
    const reader = new FileReader();
    reader.onerror = () =>
      setBackupMsg({ ok: false, text: "Could not read that file." });
    reader.onload = () => {
      const result = parseBackup(String(reader.result ?? ""));
      if (!result.ok) {
        setBackupMsg({ ok: false, text: result.error });
        return;
      }
      const confirmed = window.confirm(
        `Replace your current family (${memberCount} members) with the backup (${result.members} members, ${result.relations} relations)?\n\nYou can undo this right after.`
      );
      if (!confirmed) return;

      setUndoData(data);
      setData(result.data);
      setBackupMsg({
        ok: true,
        text:
          `Restored ${result.members} members.` +
          (result.issues.length > 0
            ? ` ${result.issues.length} invalid link(s) in the file were skipped.`
            : ""),
      });
    };
    reader.readAsText(file);
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-blue-50 flex flex-col items-center px-3 py-4 pb-24">
        <div className="text-center mt-4">
          <h2 className="text-xl font-bold text-gray-800">
            Build Your Family Legacy
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Preserve family history for future generations.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 w-full max-w-xs">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <div className="text-2xl font-bold text-blue-700">
              {memberCount}
            </div>
            <div className="text-sm text-gray-500">Members</div>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <div className="text-2xl font-bold text-green-700">
              {relationCount}
            </div>
            <div className="text-sm text-gray-500">Relations</div>
          </div>
        </div>

        {problems.length > 0 && (
          <div
            role="alert"
            className="mt-4 w-full max-w-2xl bg-red-100 border border-red-400 text-red-800 rounded-xl p-3 text-sm"
          >
            <strong>Problem found - saving is paused.</strong> {problems[0].message}{" "}
            Download a backup from Settings, then undo your last change.
          </div>
        )}

        {loadNotice.length > 0 && (
          <div className="mt-4 w-full max-w-2xl bg-yellow-100 border border-yellow-400 text-yellow-900 rounded-xl p-3 text-sm">
            <div className="flex justify-between gap-2">
              <strong>Some saved data was repaired when loading:</strong>
              <button
                onClick={() => setLoadNotice([])}
                className="font-bold"
                aria-label="Dismiss"
              >
                ✕
              </button>
            </div>
            <ul className="list-disc ml-5">
              {loadNotice.slice(0, 5).map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 w-full">
          {activeTab === "home" && <HomePage membersCount={memberCount} />}
          {activeTab === "posts" && <PostsPage />}
          {activeTab === "messages" && <MessagesPage />}

          {activeTab === "family" &&
            (!loaded ? (
              <p className="text-center text-gray-500 mt-8">Loading...</p>
            ) : memberCount === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-6 mt-4 w-full max-w-md mx-auto">
                <h2 className="text-2xl font-bold text-center mb-2">
                  🌳 Welcome to NamVamsam
                </h2>

                <p className="text-center text-gray-500 mb-6">
                  Let&apos;s start with you.
                </p>

                <AddMemberForm
                  data={data}
                  setData={setData}
                  setActiveTab={setActiveTab}
                />
              </div>
            ) : (
              <>
                {advancedMode && (
                  <div className="flex justify-center mb-4">
                    <AddMemberForm
                      data={data}
                      setData={setData}
                      setActiveTab={setActiveTab}
                    />
                  </div>
                )}

                <div className="flex justify-center mb-4">
                  <button
                    onClick={() => setActiveTab("showTree")}
                    className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-xl shadow font-semibold"
                  >
                    🌳 Show Tree
                  </button>
                </div>

                <FamilyTree data={data} setData={setData} />

                {memberCount === 1 && (
                  <div className="bg-blue-100 border border-blue-300 rounded-xl p-4 mt-4">
                    <h3 className="font-bold text-blue-900">
                      👋 Welcome {data.persons[0].name}
                    </h3>

                    <p className="text-blue-700 mt-2">
                      Great start! Now add your father or mother (or anyone
                      else) using the buttons above to begin building your
                      family tree.
                    </p>
                  </div>
                )}
              </>
            ))}

          {activeTab === "settings" && (
            <div className="text-center mt-6 max-w-md mx-auto">
              <h2 className="text-xl font-bold">Settings</h2>

              <button
                onClick={() => setAdvancedMode(!advancedMode)}
                className="mt-4 bg-gray-700 text-white px-5 py-3 rounded-xl shadow"
              >
                {advancedMode
                  ? "❌ Hide Advanced Tools"
                  : "⚙️ Show Advanced Tools"}
              </button>

              <div className="mt-6 bg-white rounded-xl shadow p-4">
                <h3 className="font-bold mb-1">Backup &amp; Restore</h3>
                <p className="text-sm text-gray-500 mb-3">
                  Save your whole family in one file you can keep safe, and load
                  it back any time.
                </p>

                <button
                  onClick={handleDownloadBackup}
                  disabled={memberCount === 0}
                  className="bg-blue-700 disabled:bg-gray-400 text-white px-5 py-3 rounded-xl shadow w-full"
                >
                  ⬇️ Download Backup
                </button>

                <label className="mt-3 block bg-green-700 text-white px-5 py-3 rounded-xl shadow cursor-pointer">
                  ⬆️ Restore From Backup
                  <input
                    type="file"
                    accept="application/json,.json"
                    aria-label="Restore backup file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleRestoreFile(file);
                      e.target.value = "";
                    }}
                  />
                </label>

                {undoData && (
                  <button
                    onClick={() => {
                      setData(undoData);
                      setUndoData(null);
                      setBackupMsg({ ok: true, text: "Restore undone." });
                    }}
                    className="mt-3 bg-yellow-600 text-white px-5 py-2 rounded-xl shadow w-full"
                  >
                    ↩️ Undo Restore
                  </button>
                )}

                {backupMsg && (
                  <p
                    role="status"
                    className={`mt-3 text-sm ${backupMsg.ok ? "text-green-700" : "text-red-600"}`}
                  >
                    {backupMsg.text}
                  </p>
                )}
              </div>

              <div>
                <button
                  onClick={() => {
                    const confirmed = window.confirm(
                      "Delete all family data? Tip: download a backup first."
                    );
                    if (!confirmed) return;

                    try {
                      localStorage.removeItem(STORAGE_KEY);
                      localStorage.removeItem("members");
                      localStorage.removeItem("relationships");
                    } catch {
                      // ignore
                    }

                    setUndoData(data);
                    setData(createEmptyFamilyData());
                    setActiveTab("family");
                  }}
                  className="mt-4 bg-red-600 text-white px-5 py-3 rounded-xl shadow"
                >
                  🗑 Clear Family Data
                </button>
              </div>
            </div>
          )}

          {activeTab === "showTree" && (
            <div className="mt-4">
              <FamilyGraph data={data} />

              <div className="text-center mt-6">
                <button
                  onClick={() => setActiveTab("family")}
                  className="bg-blue-700 text-white px-5 py-3 rounded-xl"
                >
                  ← Back To Family
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg flex justify-around py-3">
          <button onClick={() => setActiveTab("home")} className={navClass("home")}>
            🏠 Home
          </button>
          <button onClick={() => setActiveTab("posts")} className={navClass("posts")}>
            📢 Posts
          </button>
          <button
            onClick={() => setActiveTab("messages")}
            className={navClass("messages")}
          >
            💬 Messages
          </button>
          <button onClick={() => setActiveTab("family")} className={navClass("family")}>
            🌳 Family
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={navClass("settings")}
          >
            ⚙️ Settings
          </button>
        </div>
      </main>
    </>
  );
}
