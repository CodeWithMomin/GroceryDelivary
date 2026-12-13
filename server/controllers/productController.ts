import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";





//GET /api/products/flash-deals
export const getFlashDeals=async (req:Request,res:Response)=>{
    const products=await prisma.product.findMany({
        where:{stock:{gt:0}},
        orderBy:{originalPrice:"desc"},
        take:8
    })
    const productsWithDiscount=products.map((p:any)=>{
        const discount=p.originalPrice && p.price ?
         Math.round(((p.originalPrice - p.price)/ p.originalPrice) * 100):0
         return {...p,discount
         }
    })
    res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    res.json({products:productsWithDiscount})
}

// GET /api/products

export const getProducts=async(req:Request,res:Response)=>{
    const {category,search,minPrice,maxPrice,sort,limit}=req.query
    const where:any={}
    if(category && category !== "all") where.category=category as string;
    if(search) where.name={contains:search as string,mode:"insensitive"}

    if(minPrice || maxPrice){
        where.price={}
        if(minPrice) where.price.gte=Number(minPrice)
        if(maxPrice) where.price.lte=Number(maxPrice)
    }

    const orderBy:any={}
    if(sort === "price-low") orderBy.price='asc'
    else if(sort === "price-high") orderBy.price='desc'
    else if(sort === "rating") orderBy.rating='desc'
    else orderBy.createdAt="desc"

    const parsedLimit = limit ? Number(limit) : undefined
    const products=await prisma.product.findMany({
        where,
        orderBy,
        ...(parsedLimit && parsedLimit > 0 ? { take: parsedLimit } : {})
    })


    const productsWithDiscount=products.map((p:any)=>{
        const discount=p.originalPrice && p.price ?
         Math.round(((p.originalPrice - p.price)/ p.originalPrice) * 100):0
         return {...p,discount
         }
    })
   return res.json({products:productsWithDiscount})
}

//GET api/product/:id
export const getProduct=async(req:Request,res:Response)=>{
    const product=await prisma.product.findUnique({where:{id:req.params.id as string}})

    if(!product){
        res.status(404).json({message:"Product not found"})
        return;
    }
    const discount=product.originalPrice && product.price ?
         Math.round(((product.originalPrice - product.price)/ product.originalPrice) * 100):0;


    return res.json({
    product: {
        ...product,
        discount,
    },
});
}

// POST /api/product

export const createProduct=async(req:Request,res:Response)=>{
    const product =await prisma.product.create({data:req.body})
    return res.status(201).json({product})
}

//PUT    /api/product/:id

export const updateProduct=async(req:Request,res:Response)=>{
    const product =await prisma.product.update({where:{id:req.params.id as string},data:req.body})
    return res.json({product})
}


//DELETE /api/product/

// export const deleteProduct=async(req:Request,res:Response)=>{
//     await prisma.product.delete({where:{id:req.params.id as string}})
//     return res.json({message:"Product deleted Successfully."})
// }
export const deleteProduct=async(req:Request,res:Response)=>{
    await prisma.product.update({
        where:{id:req.params.id as string},
        data:{stock:Number(0)}
    })
    return res.json({message:"Product updated Successfully."})
}
