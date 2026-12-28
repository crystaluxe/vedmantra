import { prisma } from "@/lib/prisma";
import { verifiedPhone } from "@/lib/chat-access";

export async function GET(request) {
  const phone=await verifiedPhone(request);
  if(phone instanceof Response)return phone;
  const user=await prisma.user.findUnique({where:{phone},include:{wallet:true}});
  return Response.json({user},{status:user?200:404,headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request) {
  try {
    const phone=await verifiedPhone(request);
    if(phone instanceof Response)return phone;
    let user = await prisma.user.findFirst({
      where: {
        phone,
      },
      include: {
        wallet: true,
      },
    });

    const created = !user;
    if (created) {
      user = await prisma.user.create({
        data: {
          phone,
          wallet: {
            create: {
              balance: 0,
            },
          },
        },
        include: {
          wallet: true,
        },
      });
    }

    return Response.json({
      success: true, created,
      user,
    });
  } catch (error) {
    console.error("FIREBASE_LOGIN_ERROR", error);

    return Response.json(
      {
        success: false,
        error: "Unable to complete login.",
      },
      {
        status: 500,
      }
    );
  }
}