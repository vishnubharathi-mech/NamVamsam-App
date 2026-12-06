"use client";

import { useEffect, useState } from "react";
import Header from "../components/Header";
import AddMemberForm from "../components/AddMemberForm";
import FamilyTree from "../components/FamilyTree";
import FamilyGraph from "../components/FamilyGraph";
import {
  createEmptyFamilyData,
} from "@/utils/genealogyEngineV2";

import {
  addParentLink,
  addChildLink,
  addSpouseLink,
} from "@/utils/genealogyEngineV2";

import HomePage from "../components/HomePage";
import PostsPage from "../components/PostsPage";
import MessagesPage from "../components/MessagesPage";

export default function Home() {
  const [members, setMembers] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);
  const [familyDataV2, setFamilyDataV2] =
    useState(
      createEmptyFamilyData()
    );
  const [advancedMode, setAdvancedMode] =
    useState(false);
  const [activeTab, setActiveTab] =
    useState("family");
  const [showOnboarding, setShowOnboarding] =
    useState(false);
  const [showNextStep, setShowNextStep] =
    useState(false);


  useEffect(() => {

    const savedMembers =
      localStorage.getItem("members");

    const savedRelationships =
      localStorage.getItem("relationships");


    console.log("Loaded Members", savedMembers);
    console.log(
      "Loaded Relationships",
      savedRelationships
    );

    if (
      savedMembers &&
      savedMembers !== "[]"
    ) {
      setMembers(JSON.parse(savedMembers));
    }

    if (
      savedRelationships &&
      savedRelationships !== "[]"
    ) {
      setRelationships(
        JSON.parse(savedRelationships)
      );
    }
  }, []);
  useEffect(() => {
    console.log("Saving Members", members);

    localStorage.setItem(
      "members",
      JSON.stringify(members)
    );
  }, [members]);
  useEffect(() => {
    console.log(
      "Saving Relationships",
      relationships
    );

    localStorage.setItem(
      "relationships",
      JSON.stringify(relationships)
    );
  }, [relationships]);

  console.log("Members", members);
  console.log("Relationships", relationships);
  console.log("V2", familyDataV2);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-blue-50 flex flex-col items-center px-3 py-4">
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
              {members.length}
            </div>

            <div className="text-sm text-gray-500">
              Members
            </div>

          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">

            <div className="text-2xl font-bold text-green-700">
              {relationships.length}
            </div>

            <div className="text-sm text-gray-500">
              Relations
            </div>

          </div>

        </div>

        <div className="mt-4 w-full">

          {activeTab === "home" && (
            <HomePage
              membersCount={members.length}
            />
          )}
          {activeTab === "posts" && (
            <PostsPage />
          )}
          {activeTab === "messages" && (
            <MessagesPage />
          )}

          {activeTab === "family" && (

            members.length === 0 ? (

              <div className="bg-white rounded-2xl shadow-lg p-6 mt-4 w-full max-w-md">

                <h2 className="text-2xl font-bold text-center mb-2">
                  🌳 Welcome to NamVamsam
                </h2>

                <p className="text-center text-gray-500 mb-6">
                  Let's start with you.
                </p>

                <AddMemberForm
                  members={members}
                  setMembers={setMembers}
                  relationships={relationships}
                  setRelationships={setRelationships}
                  setActiveTab={setActiveTab}
                  familyDataV2={familyDataV2}
                  setFamilyDataV2={setFamilyDataV2}
                />


              </div>

            ) : (

              <>
                {advancedMode && (
                  <AddMemberForm
                    members={members}
                    setMembers={setMembers}
                    relationships={relationships}
                    setRelationships={setRelationships}
                    setActiveTab={setActiveTab}
                    familyDataV2={familyDataV2}
                    setFamilyDataV2={setFamilyDataV2}
                  />
                )}
                <div className="flex justify-center mb-4">

                  <button
                    onClick={() =>
                      setActiveTab("showTree")
                    }
                    className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-xl shadow font-semibold"
                  >
                    🌳 Show Tree
                  </button>

                </div>


                <FamilyTree
                  relationships={relationships}
                  members={members}
                  setMembers={setMembers}
                  setRelationships={setRelationships}

                  familyDataV2={familyDataV2}
                  setFamilyDataV2={setFamilyDataV2}
                />
                {members.length === 1 && (

                  <div className="bg-blue-100 border border-blue-300 rounded-xl p-4 mb-4">

                    <h3 className="font-bold text-blue-900">
                      👋 Welcome {members[0].name}
                    </h3>

                    <p className="text-blue-700 mt-2">
                      Great start! Now add your father or mother to begin building your family tree.
                    </p>

                  </div>

                )}

              </>

            )

          )}

          {activeTab === "settings" && (

            <div className="text-center mt-6">

              <h2 className="text-xl font-bold">
                Settings
              </h2>

              <button
                onClick={() =>
                  setAdvancedMode(
                    !advancedMode
                  )
                }
                className="mt-4 bg-gray-700 text-white px-5 py-3 rounded-xl shadow"
              >
                {
                  advancedMode
                    ? "❌ Hide Advanced Tools"
                    : "⚙️ Show Advanced Tools"
                }
              </button>
              <button
                onClick={() => {

                  const confirmed =
                    confirm(
                      "Delete all family data?"
                    );

                  if (!confirmed) return;

                  localStorage.removeItem(
                    "members"
                  );

                  localStorage.removeItem(
                    "relationships"
                  );

                  setMembers([]);
                  setRelationships([]);

                  setFamilyDataV2(
                    createEmptyFamilyData()
                  );

                  setActiveTab("family");

                }}

                className="mt-4 bg-red-600 text-white px-5 py-3 rounded-xl shadow"
              >
                🗑 Clear Family Data
              </button>
            </div>

          )}
          {activeTab === "showTree" && (

            <div className="mt-4">

              <FamilyGraph
                members={members}
                relationships={relationships}
              />

              <div className="text-center mt-6">

                <button
                  onClick={() =>
                    setActiveTab("family")
                  }
                  className="bg-blue-700 text-white px-5 py-3 rounded-xl"
                >
                  ← Back To Family
                </button>

              </div>

            </div>

          )}

        </div>
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg flex justify-around py-3">

          <button
            onClick={() => setActiveTab("home")}
            className={
              activeTab === "home"
                ? "text-blue-600 font-bold"
                : "text-gray-500"
            }
          >
            🏠 Home
          </button>
          <button
            onClick={() => setActiveTab("posts")}
            className={
              activeTab === "home"
                ? "text-blue-600 font-bold"
                : "text-gray-500"
            }
          >
            📢 Posts
          </button>
          <button
            onClick={() => setActiveTab("messages")}
            className={
              activeTab === "home"
                ? "text-blue-600 font-bold"
                : "text-gray-500"
            }
          >
            💬 Messages
          </button>

          <button
            onClick={() => setActiveTab("family")}
            className={
              activeTab === "family"
                ? "text-blue-600 font-bold"
                : "text-gray-500"
            }
          >
            🌳 Family
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={
              activeTab === "settings"
                ? "text-blue-600 font-bold"
                : "text-gray-500"
            }
          >
            ⚙️ Settings
          </button>

        </div>
      </main>
    </>
  );
}
