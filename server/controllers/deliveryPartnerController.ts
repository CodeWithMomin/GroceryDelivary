import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'


const genrateToken=(id:string)=>{
    return jwt.sign({id,role:'delivery'},process.env.JWT_SECRET as string,
        {expiresIn:"30d"}
    )
}

// login delivery partner
// POST /api/delivery/login
export const loginPartner=async (req:Request,res:Response)=>{
const {email,password}=req.body
if(!email || !password){
    return res.status(400).json({message:"Please provide email and password"})
}
const partner=await prisma.deliveryPartner.findUnique({
    where:{email:email.toLowerCase()}
})
if(!partner){
     return res.status(401).json({message:"Invalid email or password"})
}
if(!partner.isActive){
     return res.status(401).json({message:"Your account has been deactivated."})
}
const isMatch=await bcrypt.compare(password,partner.password)
if(!isMatch){
       return res.status(401).json({message:"You have entered wrong password."})
}
const token=genrateToken(partner.id)
const {password:_,...partnerData}=partner

res.json({partner:partnerData,token})
}

//Get assigned deliveries
// GET /api/deliveries/my-deliveries
export const getMyDeliveries=async (req:Request,res:Response)=>{
    const {status}=req.query
    const where:any={deliveryPartnerId:req.partner!.id}

    const normalizedStatus = typeof status === "string" ? status.toLowerCase() : "";
    if(normalizedStatus === "active"){
        where.status ={in:["Assigned","Packed","Out for Delivery"]}
    }else if(normalizedStatus === "completed"){
         where.status ={in:["Delivered","Cancelled"]}
    }

    const orders=await prisma.order.findMany({where,
        include:{
            user:{
                select:{name:true,email:true,phone:true}
            }
        },
        orderBy:{createdAt:'desc'}
    })
    res.json({orders})
}
// Get single delivery
// GET /api/delivery/my-delivereies/:id
export const getDeliveryDetails=async (req:Request,res:Response)=>{
const order= await prisma.order.findFirst({
    where:{id:req.params.id as string, deliveryPartnerId:req.partner!.id},
    include:{
          user:{
                select:{name:true,email:true,phone:true}
            }
    }
})
if(!order)
   {

     return res.status(404).json({message:"delivery not found."})
}
    res.json({order})
   }

   // complete delivery with otp
   // PUT /api/delivery/my-delivereies/:id/complete
   export const completeDelivery=async (req:Request,res:Response)=>{
        const {otp}=req.body  
        const order= await prisma.order.findFirst({
            where:{id:req.params.id as string, deliveryPartnerId:req.partner!.id},
        })
        if(!order || order.status === "Cancelled" || order.status=== "Delivered"){
            return res.status(401).json({message:"Invalid request"})
        }
        if(order.deliveryOtp !== otp){
            return res.status(400).json({message:"Invalid Request."})
        }
        const history=order.statusHistory as any[];
        history.push({
            status:"Delivered",
            note:"Delivered by partner ",
            timeStamp:new Date()
        })

        const updateOrder=await prisma.order.update({
            where:{id:order.id},
            data:{
                status:"Delivered",
                statusHistory:history,
                deliveryOtp:""
            }
        })

        res.json({order:updateOrder,message:"Delivery Completed Successfully."})
   }

   // Cancel Delivery
   // DELETE /api/delivery/my-delivereies/:id/cancel

      export const cancelDelivery=async (req:Request,res:Response)=>{
            const {reason}=req.body
            const order=await prisma.order.findFirst({
                where:{id:req.params.id as string,
                    deliveryPartnerId:req.partner!.id
                }

            })
            if(!order || order!.status === "Delivered"){
                res.status(400).json({message:"Cannot cancel delivered order."})
            }
            const history=order!.statusHistory as any[]
            history.push({status:"Cancelled",note:reason || " ",
                timeStamp:new Date()
            })
                const updateOrder=await prisma.order.update({
                    where:{id:order!.id},
                    data:{
                        status:"Cancelled",
                        statusHistory:history
                    }
                })
                    res.json({order:updateOrder,message:"Order Cancelled Successfully."})
            
      }

      // Update order status
      // PUT /api/delivery/my-deliveries/:id/status
      export const updateDeliveryStatus=async (req:Request,res:Response)=>{
            const {status}=req.body
            const allowedStatus=["Packed","Out for Delivery"]


            if(!allowedStatus.includes(status)){
                return res.status(400).json({message:"Invalid status update."})
            }
            const order=await prisma.order.findFirst({
                where:{id:req.params.id as string ,deliveryPartnerId:req.partner!.id}

            })
            if (!order) {
                return res.status(404).json({
                    message: "Order not found"
                });
                    }
            const history=order!.statusHistory as any[]
            history.push({status:status,note:`Status updated to ${status}`,
                timeStamp:new Date()
            })

            const updateOrder=await prisma.order.update({
                where:{id:order!.id },
                data:{status,statusHistory:history}
            })
            res.json({order:updateOrder})
      }

      //Update Live location
      export const updateLiveLocation=async (req:Request,res:Response)=>{
        const {lat,lng}=req.body
        const order=await prisma.order.findFirst({
            where:{
                id:req.params.id as string,
                deliveryPartnerId:req.partner!.id,
                status:{in:["Assigned","Packed","Out for Delivery"]}
            }
        })
            if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }
        await prisma.order.update({
            where:{id:order!.id},
            data:{liveLocation:{lat,lng},updatedAt:new Date()}
        })

        res.json({succes:true})
      }