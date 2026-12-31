import { useEffect, useState } from "react";
import { CloseX } from "./CloseX";
import {
  cloudServiceName, cloudStatus, connectPlayCloud, onCloudStatus, restorePlayCloud, uploadPlayCloud, type CloudStatus,
} from "../save/playCloud";

function useCloudStatus(): CloudStatus {
  const [s, setS] = useState<CloudStatus>(cloudStatus());
  useEffect(() => onCloudStatus(setS), []);
  return s;
}

function when(at: number | null): string {
  if (!at) return "";
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Play 게임즈(iOS 는 Game Center) 저장 칸 — 세이브 백업 창과 고르기 창이 같이 쓴다. 앱이 아니면 아무것도 안 그린다 */
export function PlayCloudPanel({ userHash }: { userHash: string }) {
  const s = useCloudStatus();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  if (s.kind === "off") return null;

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setMessage("");
    try { await task(); } finally { setBusy(false); }
  };
  const restore = () => run(async () => {
    if (!confirming) {
      setConfirming(true);
      setMessage("이 기기의 세이브를 덮어씁니다. 한 번 더 누르면 불러옵니다.");
      return;
    }
    const r = await restorePlayCloud(userHash);
    setConfirming(false);
    if (!r.ok) { setMessage(`불러오기 실패: ${r.reason}`); return; }
    setMessage("불러왔습니다. 다시 시작합니다.");
    window.setTimeout(() => window.location.reload(), 1200);
  });

  return (
    <div className="play-cloud" data-play-cloud={s.kind}>
      <p className="play-cloud-title">{cloudServiceName()} 저장</p>
      {s.kind === "signed-out" && (
        <>
          <p className="backup-note">로그인하면 기기를 바꿔도 이어 할 수 있습니다.</p>
          <button type="button" className="cta" disabled={busy} onClick={() => void run(() => connectPlayCloud(userHash, true))}>
            {cloudServiceName()} 로그인
          </button>
        </>
      )}
      {s.kind === "error" && (
        <>
          <p className="backup-note">연결하지 못했습니다. ({s.message})</p>
          <button type="button" className="cta" disabled={busy} onClick={() => void run(() => connectPlayCloud(userHash, true))}>
            다시 연결
          </button>
        </>
      )}
      {s.kind === "synced" && (
        <>
          <p className="backup-note">
            {s.playerName} 계정에 저장합니다.{s.syncedAt ? ` 마지막 저장 ${when(s.syncedAt)}` : ""}
          </p>
          <button type="button" className="cta" disabled={busy} onClick={() => void run(() => uploadPlayCloud(userHash))}>
            {busy ? "저장 중…" : "지금 저장"}
          </button>
        </>
      )}
      {s.kind === "conflict" && s.cloudNewer && (
        <p className="backup-note">
          {s.playerName} 계정의 진행(STAGE {s.cloudStage})은 더 새 버전 앱에서 저장됐습니다. 앱을 업데이트한 뒤 불러오세요.
        </p>
      )}
      {s.kind === "conflict" && !s.cloudNewer && (
        <>
          <p className="backup-note">
            {s.playerName} 계정에 다른 진행이 있습니다. 어느 쪽으로 이어 할지 골라 주세요.
          </p>
          <button type="button" className={`cta ${confirming ? "backup-danger" : ""}`} disabled={busy} onClick={() => void restore()}>
            {confirming ? "정말 덮어쓰고 불러오기" : `클라우드 진행 불러오기 (STAGE ${s.cloudStage}, ${when(s.cloudAt)})`}
          </button>
          <button type="button" className="cta cta-ghost" disabled={busy} onClick={() => void run(() => uploadPlayCloud(userHash, { force: true }))}>
            이 기기 진행으로 저장 (STAGE {s.localStage})
          </button>
        </>
      )}
      {message && <p className="backup-message">{message}</p>}
    </div>
  );
}

/** 클라우드와 이 기기 진행이 다를 때 한 번 묻는다. 닫으면 이번 실행에서는 다시 띄우지 않고, 고를 때까지 올리지 않는다 */
export function PlayCloudChoice({ userHash }: { userHash: string }) {
  const s = useCloudStatus();
  const [closed, setClosed] = useState(false);
  if (closed || s.kind !== "conflict") return null;
  return (
    <div className="exit-modal backup-modal" role="dialog" aria-modal="true">
      <div className="exit-card backup-card">
        <CloseX onClose={() => setClosed(true)} />
        <h2 className="exit-title">이어 할 진행 고르기</h2>
        <PlayCloudPanel userHash={userHash} />
      </div>
    </div>
  );
}
