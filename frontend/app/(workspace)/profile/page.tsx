import type { Metadata } from "next";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { WorkspacePageGate } from "@/components/workspace/workspace-access";

export const metadata: Metadata = {
  title: "Edit profile",
};

export default function ProfilePage() {
  return (
    <WorkspacePageGate>
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <h1 className="font-serif text-5xl">Edit profile</h1>
        <p className="mt-2 mb-10 text-slate">
          Keep this up to date so the assistant tailors its help to you.
        </p>
        <ProfileEditor />
      </div>
    </WorkspacePageGate>
  );
}
