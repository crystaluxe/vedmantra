// 'recent' is the time of the last message, not the time staff opened the room.
export function replyState(chat) {
  if (chat.status === 'QUEUED') return 'Waiting';
  if (chat.status !== 'ACTIVE') return ({RECHARGING:'Recharging', PAUSED_FREE:'Paused', ENDED:'Ended'})[chat.status] || 'Other';
  if (chat.incoming) return 'Needs reply';
  return chat.recent ? 'Replied' : 'No messages';
}

export function messageUpdate(result) {
  const last = result.messages?.at(-1);
  if (!last) return null;
  return {incoming:last.role === 'user', recent:last.at};
}

export function mergeStatus(row, id, status, message) {
  if (!row || row.id !== id) return row;
  if (row.status === 'ENDED' || (message && row.recent > message.recent && status !== 'ENDED')) return row;
  return {...row, status, incoming:false, ...message};
}

export function temporary(error) {
  return [408,429,500,502,503,504].includes(error.status) ||
    error.name === 'TimeoutError' || error.code === 'auth/network-request-failed' ||
    /failed to fetch|unable to fetch|load failed|networkerror|network request failed/i.test(error.message);
}

export async function deskRequest(url,user,op,data,signalKey) {
  const read = ['staffList','staffProfiles','staffRead','panelSession'].includes(op);
  let forceRefresh=false;
  for(let turn=0;;turn++){
    try {
      const token = await user.getIdToken(turn===1 && forceRefresh);
      const response = await fetch(url,{
        method:'POST',
        headers:{'Content-Type':'application/json','x-team-token':token,
          ...(signalKey ? {'x-vm-signal':signalKey} : {})},
        body:JSON.stringify({op,data}),
        ...(read ? {signal:AbortSignal.timeout(20000)} : {})
      });
      const result=await response.json().catch(()=>null);
      if(response.ok && result)return result;
      const status=response.ok?502:response.status;
      throw Object.assign(new Error(result?.error || (status===401?'Sign in again':'Unable to connect. Please retry.')),{status});
    } catch(error) {
      // Writes may have committed even if the response was lost. Never replay them.
      if(!read || turn || error.status===429 || !(temporary(error)||error.status===401)) throw error;
      forceRefresh=error.status===401;
      if(!forceRefresh)await new Promise(resolve=>setTimeout(resolve,600));
    }
  }
}
