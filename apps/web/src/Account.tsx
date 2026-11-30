import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { es as m } from "@yalda/i18n";
import { Glyph, glyphs } from "./Icon";
import { createAccountClient, validateCredentials, type AccountClient, type AccountError } from "./sync";

/** The app's account client; absent when the build has no `VITE_API_URL`, which hides accounts entirely. */
export const accountClient = createAccountClient(import.meta.env.VITE_API_URL);

const useAccount = (client: AccountClient) => useSyncExternalStore(client.subscribe, client.getState);

/** Header button: «Iniciar sesión», or the username with a subtle sync state. */
export function AccountButton({ client, onOpen }: { client: AccountClient; onOpen: () => void }) {
  const { account, status, checked } = useAccount(client);
  if (!checked) return null;
  return (
    <button className="account-button" data-status={account ? status : undefined} onClick={onOpen}>
      {account ? (
        <>
          <span className="sync-dot" aria-hidden="true" />
          <span>{account.username}</span>
          <small>{m.syncStatus[status]}</small>
        </>
      ) : (
        m.signIn
      )}
    </button>
  );
}

const modes = ["signIn", "signUp"] as const;
type Mode = (typeof modes)[number];

export function AccountDialog({ client, close, onSignedOut }: { client: AccountClient; close: () => void; onSignedOut: () => void }) {
  const { account, status } = useAccount(client);
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("signIn");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [invalid, setInvalid] = useState<{ username?: true; password?: true }>({});
  const [error, setError] = useState<AccountError>();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const valid = validateCredentials(username, password);
    if (!valid.ok) {
      setInvalid(valid.errors);
      return;
    }
    setInvalid({});
    setBusy(true);
    const result = await (mode === "signIn" ? client.login : client.register)(valid.credentials);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPassword("");
  }

  async function signOut() {
    setError(undefined);
    setBusy(true);
    const result = await client.logout();
    setBusy(false);
    setConfirming(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSignedOut();
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(undefined);
    setInvalid({});
  };

  return (
    <dialog
      ref={ref}
      className="account-dialog"
      aria-label={m.account}
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="row">
        <label>{m.account}</label>
        <button className="icon" aria-label={m.closeAccount} onClick={close}>
          <Glyph icon={glyphs.close} />
        </button>
      </div>
      {account ? (
        <>
          <p className="account-name">{m.signedInAs(account.username)}</p>
          <p className="account-status" data-status={status}>
            <span className="sync-dot" aria-hidden="true" />
            {m.syncStatus[status]}
          </p>
          {confirming ? (
            <div className="account-confirm" role="alertdialog" aria-label={m.signOut}>
              <p>{m.signOutConfirm}</p>
              <button className="amber-button" disabled={busy} onClick={() => void signOut()}>
                {m.signOutConfirmAction}
              </button>
              <button className="ghost-button" disabled={busy} onClick={() => setConfirming(false)}>
                {m.cancel}
              </button>
            </div>
          ) : (
            <div className="account-actions">
              <button className="ghost-button" disabled={status === "syncing"} onClick={() => void client.syncNow()}>
                {m.syncNow}
              </button>
              <button className="ghost-button" disabled={busy} onClick={() => setConfirming(true)}>
                {m.signOut}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="options account-modes" role="group">
            {modes.map(option => (
              <button key={option} aria-pressed={mode === option} onClick={() => switchMode(option)}>
                {m[option]}
              </button>
            ))}
          </div>
          <p>{m.accountInfo}</p>
          <form className="account-form" onSubmit={(event) => void submit(event)} noValidate>
            <label>
              {m.username}
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                aria-invalid={invalid.username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <small>{m.usernameHint}</small>
            </label>
            <label>
              {m.password}
              <input
                name="password"
                type="password"
                autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                value={password}
                aria-invalid={invalid.password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <small>{m.passwordHint}</small>
            </label>
            <button className="amber-button" type="submit" disabled={busy}>
              {m[mode]}
            </button>
          </form>
        </>
      )}
      {error && (
        <p className="account-error" role="alert">
          {m.accountErrors[error]}
        </p>
      )}
    </dialog>
  );
}
