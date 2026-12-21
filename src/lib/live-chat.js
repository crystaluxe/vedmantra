export function roomResponse(chat) {
  const discarded = chat.liveOnly === true && !["ACTIVE","RECHARGING"].includes(chat.status);
  return {discarded, messages: discarded ? [] : chat.messages};
}

export function ownsChat(verified, requested) {
  return Number.isSafeInteger(verified) && verified>0 && verified===requested;
}

export function lowBalance(balance,rate) {
  return balance>0 && rate>0 && balance*5<rate*6;
}
