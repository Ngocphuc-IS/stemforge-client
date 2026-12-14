import ErrorSummary from "./forms/ErrorSummary";
import { fieldRules, httpsImageError, focusFirstError } from "../lib/formFeedback";
import { useRef, useState } from "react";
import Modal from "./Modal";
import TextField from "./TextField";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { fetchProfile, updateProfile } from "../lib/profileApi";
export default function EditProfileDialog({ profile, onClose, onSaved, onRefresh }) {
  const [name, setName] = useState(profile.displayName), [bio, setBio] = useState(profile.bio), [avatar, setAvatar] = useState(profile.avatarUrl ?? "");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const formRef=useRef(null), [errors,setErrors]=useState({});
  const lock = useRef(false), begin = useOwnerRequest();
  const patch = { revision: profile.revision };
  if (name.trim() !== profile.displayName) patch.displayName = name.trim();
  if (bio.trim() !== profile.bio) patch.bio = bio.trim();
  if ((avatar.trim() || null) !== profile.avatarUrl) patch.avatarUrl = avatar.trim() || null;
  const changed = Object.keys(patch).length > 1;
  async function submit(event) {
    event.preventDefault();
    if (lock.current || !changed) return;
    const found={displayName:fieldRules.displayName(name),bio:fieldRules.bio(bio),avatarUrl:httpsImageError(avatar)};
    setErrors(found);
    if(Object.values(found).some(Boolean)){requestAnimationFrame(()=>focusFirstError(formRef.current,found));return;}
    lock.current = true; setBusy(true); setError("");
    const request = begin();
    try {
      let result;
      try { result = await updateProfile(patch, request.signal); }
      catch (failure) {
        if (request.stale() || failure.name === "AbortError") return;
        if (!failure.status || failure.status === 409 || failure.status >= 500 || failure.status < 300) {
          const current = await fetchProfile(profile._id, request.signal);
          if (!(current.data.revision > profile.revision && Object.entries(patch).every(([key, value]) => key === "revision" ||
            (key === "displayName" ? current.data.displayName === (value || current.data.username) : current.data[key] === value)))) throw failure;
          result = current;
        } else throw failure;
      }
      if (!request.stale()) onSaved(result.data);
    } catch (failure) {
      if (!request.stale() && failure.name !== "AbortError") setError(failure.status === 409 ? "Your profile changed in another tab. Reload before editing again." : failure.message || "Could not confirm the save. Reload your profile before retrying.");
    } finally { lock.current = false; if (!request.stale()) setBusy(false); }
  }
  return <Modal title="Edit profile" onClose={onClose} busy={busy}>
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
      <ErrorSummary errors={errors} labels={{displayName:"Display name",bio:"Bio",avatarUrl:"Avatar image URL"}} scope={formRef}/>
      <TextField fieldKey="displayName" counterLimit={80} validate={fieldRules.displayName} label="Display name" value={name} onChange={event => {setName(event.target.value);setErrors(old=>({...old,displayName:fieldRules.displayName(event.target.value)}));}} maxLength={80} disabled={busy}
        hint={"Your sign-in username stays " + profile.username + "."} />
      <TextField fieldKey="avatarUrl" validate={httpsImageError} error={errors.avatarUrl} label="Avatar image URL" type="url" value={avatar} onChange={event => {setAvatar(event.target.value);setErrors(old=>({...old,avatarUrl:undefined}));}} maxLength={2048} disabled={busy}
        hint="HTTPS image URL. Clear it to use your initial. No image upload is needed." />
      <TextField label="Bio" fieldKey="bio" multiline rows={4} counterLimit={280} validate={fieldRules.bio} value={bio} disabled={busy}
        onChange={event=>{setBio(event.target.value);setErrors(old=>({...old,bio:fieldRules.bio(event.target.value)}));}} hint="Public on your profile. Leave blank to remove your bio." />
      {error && <p role="alert" className="text-sm text-drums">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="profile-button profile-primary" disabled={!changed || busy || Boolean(fieldRules.bio(bio) || fieldRules.displayName(name))}>{busy ? "Saving..." : "Save profile"}</button>
        <button type="button" className="profile-button" onClick={onClose} disabled={busy}>Cancel</button>
        {error && <button type="button" className="profile-button" onClick={onRefresh} disabled={busy}>Reload profile</button>}
      </div>
    </form>
  </Modal>;
}
