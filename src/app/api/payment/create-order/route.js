import {randomUUID} from "node:crypto";
import Razorpay from "razorpay";
import {verifiedCustomer} from "@/lib/chat-access";
import {prisma} from "@/lib/prisma";

export async function POST(req) {
  try {
    const owner=await verifiedCustomer(req);
    if(owner instanceof Response)return owner;
    const {amount,userId}=await req.json();
    if(owner.id!==Number(userId)||![99,199,499,999,100,250,500].includes(amount))
      return Response.json({error:"Check account and pack."},{status:400});
    const recent=await prisma.$queryRaw`SELECT 1 FROM mobile.direct_orders WHERE customer=${owner.id} AND created_at>now()-interval '1 hour' OFFSET 19 LIMIT 1`;
    if(recent.length)return Response.json({error:"Too many attempts. Try later."},{status:429});
    const key=process.env.RAZORPAY_KEY_ID;
    const gateway=new Razorpay({key_id:key,key_secret:process.env.RAZORPAY_KEY_SECRET});
    const order=await gateway.orders.create({amount:amount*100,currency:"INR",receipt:randomUUID(),notes:{purpose:"wallet_recharge"}});
    if(order.amount!==amount*100 || order.currency!=="INR" || !/^order_[A-Za-z0-9]+$/.test(order.id))throw Error();
    await prisma.$executeRaw`INSERT INTO mobile.direct_orders(id,customer,amount) VALUES(${order.id},${owner.id},${amount})`;
    return Response.json({success:true,id:order.id,amount:order.amount,key,order:{id:order.id,amount:order.amount}});
  } catch {
    return Response.json({error:"Unable to create payment order."},{status:500});
  }
}
