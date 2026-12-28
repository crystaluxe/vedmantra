import {createHmac,timingSafeEqual} from "node:crypto";

export function validSignature(order,payment,signature,secret) {
  if(!/^order_[a-zA-Z0-9]+$/.test(order)||!/^pay_[a-zA-Z0-9]+$/.test(payment)||!/^\w{64}$/.test(signature)||!/^[0-9a-f]+$/.test(signature))return false;
  return timingSafeEqual(createHmac("sha256",secret).update(order+"|"+payment).digest(),Buffer.from(signature,"hex"));
}

export function captured(order,payment,id){
  return payment?.id===id && payment.order_id===order.id && payment.status==="captured"
    && payment.captured===true && payment.amount===order.amount*100 && payment.currency==="INR" && !payment.amount_refunded;
}

export async function credit(tx,order,paymentId) {
  const count=await tx.$executeRaw`UPDATE mobile.direct_orders SET payment=${paymentId},credited_at=now()
    WHERE id=${order.id} AND customer=${order.customer} AND payment IS NULL`;
  if(count===1){
    await tx.wallet.update({where:{userId:order.customer},data:{
      balance:{increment:order.amount},transactions:{create:{amount:order.amount,razorpayOrderId:order.id,razorpayPaymentId:paymentId,status:"SUCCESS"}}
    }});
    return true;
  }
  return false;
}
