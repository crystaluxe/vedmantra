import Razorpay from "razorpay";
import {verifiedCustomer} from "@/lib/chat-access";
import {prisma} from "@/lib/prisma";
import {captured,validSignature,credit} from "@/lib/direct-payment";

export async function POST(req){
  try{
    const owner=await verifiedCustomer(req);
    if(owner instanceof Response)return owner;
    const body=await req.json();
    if(body.recover===true){
      const gateway=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
      const pending=await prisma.$queryRaw`SELECT * FROM mobile.direct_orders WHERE customer=${owner.id} AND payment IS NULL AND created_at>now()-interval '24 hours' ORDER BY created_at DESC LIMIT 5`;
      const receipts=[];
      for(const order of pending){
        const payments=await gateway.orders.fetchPayments(order.id);
        const paid=payments.items.find(p=>captured(order,p,p.id));
        if(paid && await prisma.$transaction(tx=>credit(tx,order,paid.id))) receipts.push({id:order.id,amount:order.amount});
      }
      return Response.json({success:true,credited:receipts.length>0,receipts});
    }
    const id=body.id??body.razorpay_order_id, payment=body.payment??body.razorpay_payment_id;
    const secret=process.env.RAZORPAY_KEY_SECRET;
    if(!validSignature(id,payment,body.signature??body.razorpay_signature,secret))
      return Response.json({error:"Invalid payment signature."},{status:400});
    const [order]=await prisma.$queryRaw`SELECT * FROM mobile.direct_orders WHERE id=${id} AND customer=${owner.id}`;
    if(!order || (order.payment && order.payment!==payment))
      return Response.json({error:"Order not found for this account."},{status:403});
    const receipts=[];
    if(!order.payment){
      const gateway=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:secret});
      let receipt=await gateway.payments.fetch(payment);
      for(let n=0;n<3 && receipt.status==="authorized";n++){
        await new Promise(resolve=>setTimeout(resolve,1000));
        receipt=await gateway.payments.fetch(payment);
      }
      if(!captured(order,receipt,payment))return Response.json({error:"Awaiting capture. Please check your wallet before retrying."},{status:409});
      if(await prisma.$transaction(tx=>credit(tx,order,payment)))receipts.push({id,amount:order.amount});
    }
    return Response.json({success:true,credited:true,receipts});
  }catch{
    return Response.json({error:"Check your wallet before trying again."},{status:500});
  }
}
