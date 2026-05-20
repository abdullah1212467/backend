  require('dotenv').config()
  let express = require('express')
let mongoose = require('mongoose')
let jwt = require("jsonwebtoken")
let redis = require("redis")
let app= express()
let cors =require("cors");
// let path = require("path")
let port = process.env.PORT ||  3000

   app.use(express.urlencoded({extended:false}))
   app.use(express.json())
   app.use(cors())


// set ejs work 
// app.set('view engine' ,"ejs")
// app.set("views", path.resolve("./views"))

//////////////////
 let secretkey= process.env.SECRET_KEY

app.listen(port,()=>{
    console.log(`http://localhost:${port}/url`)
} )

let voterSchema = new mongoose.Schema({
   name:{
    type :String,
     required:true
   },
   password: {
  type: String,
  required: true
},
   fathername:{
    type :String,
     required:true
   },
    age:{
    type :Number,
   },
    address:{
    type :String,
   },
    cnic:{
    type :Number,
    required:true,
    unique: true
   },
    isvited:{                       
    type :Boolean,
    default:false
   },
   statuse:{
    type:String,
    enum :["voter", "admin"],
    default: "voter"
   }
},{timestamps:true})

let candidateSchema = new mongoose.Schema({
   name:{
    type :String,
     required:true
   },
   party:{
    type :String,
     required:true
   },
    age:{
    type :Number,
   },
    voatCount:{
    type :Number,
    default:0
   },
   voter:[
        {  
           users : {
          type: mongoose.Schema.Types.ObjectId,
          ref:'votermodel',
          required:true
        },
           votedAt:{
          type: Date,
          default: Date.now()
        }
      }
   ]
  
},{timestamps:true})

let candidateModel =mongoose.model("candidateModel" ,candidateSchema)

///make model
let votermodel = mongoose.model("voterSchema",voterSchema)
// mongoDB connection locally 
//   mongoose.connect("mongodb://127.0.0.1:27017/votermodel").then(
// ()=> { console.log("database is connect locally")}
//   )

//database is connecting globally
    mongoose.connect(process.env.MONGO_URL).then(
()=> { console.log("database is connect globelly")}
  )


// E54E3Zd4qFwOZLwR
// abdullahifti467_db_user
// mongodb+srv://abdullahifti467_db_user:E54E3Zd4qFwOZLwR@votingapp.2ei1mjd.mongodb.net/?appName=VotingApp
  // varify the token 
let jwtauthmeddlewaer = (req, res, next)=>{

   let authorization = req.headers.authorization;
 if (!authorization) return res.status(401).json({error: "authorization is not find "})
   

 let token = req.headers.authorization.split(' ')[1];
 if (!token) return res.status(401).json({error: "token is not find "})
   
  let decoded =jwt.verify(token, secretkey)
  // console.log(decoded)
   req.user= decoded
  next()
 }

// token generate 
 const generateToken =(userdata)=>{
    const payload= userdata
    //  console.log(payload)+
    const token = jwt.sign(payload, secretkey);

    return token;
};



  // for geting information ffrom the user
app.post('/signup',async(req,res)=>{
  try{
let userdata1 = req.body
let newvoter = new votermodel(userdata1)
let response = await newvoter.save()
 const payload = {
        id: response.id,
        cnic: response.cnic,
        password: response.password
    };
    let token = generateToken(payload)
    res.status(200).json({"message": "login Successfully",token})
  }catch(err){
    console.log(err )
  }

   })

     
app.post('/login',async(req,res)=>{
  try{
let { name, cnic, password } = req.body
// console.log(cnic)
let user =await votermodel.findOne({ cnic })
if(!user)   return res.status(404).json({ message: "User not exers" });
  if(password != user.password)   return res.status(404).json({ message: "password is not exist" });
    //  console.log(user)
 const payload = {
        id: user.id,
        cnic: user.cnic,
        password: user.password
    };
    // console.log(payload)
    let token = generateToken(payload)
    res.status(200).json({message: "login successffully",token,
    role: user.statuse})
  }catch(err){
    console.log(err )
  }

   })

   const client = redis.createClient({
  url: process.env.REDIS_URL
});

client.on("error", (err) => {
  console.log("Redis Error:", err);
});

async function connectRedis() {
  try {
    await client.connect();
    console.log("Redis Connected Successfully");
  } catch (err) {
    console.log("Redis Connection Failed:", err);
  }
}

connectRedis();
//for getting our profile
   app.get('/profile',jwtauthmeddlewaer,async(req,res)=>{
  try{
    let getter =await client.get("allData")
let {id, cnic} =await req.user
 if(!getter) {
    let user =await votermodel.findOne({cnic})
if(!user) return res.status(404).json({"message": "this person is not exist "})

      let result=await client.setEx("allData" ,300 ,JSON.stringify(user) )
      if (!result) return res.status(500).json({message: "internal server error" })
      // console.log("cache miss ") 
          return res.status(200).json({message: "data is comming from sirver" ,data:user})
       
  }else {
  let result1=JSON.parse(getter)
  // console.log('cache hit yaaaa')
  return res.status(200).json({ 
      message: "Data is fetch from the cache",
      data: result1
    })
}

  }catch(err){
    console.log(err )
  }

   })







//    /////////practise for the redis  cli   /////////////////////////
//      app.get('/profile/ali',async(req,res)=>{
//   try{

// // let user = await votermodel.find()
// // if(!user) return res.json({"message": "this profile is not exixt"})
//  let getter =await client.get("allData")
//   if(!getter) {
//     let user = await votermodel.find()
// if(!user) return res.json({"message": "this profile is not exixt"})
//       let result=await client.setEx("allData" ,300 ,JSON.stringify(user) )
//       if (!result) return res.status(500).json({message: "internal server error" })

//       console.log("cache hitt ") 
//           return res.status(200).json({message: "data is comming from sirver" ,Data:[user]})
       
//   }else {
//   let result1=JSON.parse(getter)
//   console.log('cache hit yaaaa')
//    res.status(200).json({ 
//       message: "Data is fetch from the cache",
//       user:[result1]
//     })
// }
//   }catch(err){
//     console.log(err )
//   }

//    })





   //  candidate routers 




//for checking the user is admin ornot 
   let verify_person_is_admin = async (userid)=>{
    try{
      let user = await votermodel.findById(userid)
      // console.log(user)
      return user.statuse==="admin"
    }catch(err){
   return false
    }
   }

app.post('/candidate/generate',jwtauthmeddlewaer,async(req,res)=>{
  try{

    let values =await verify_person_is_admin(req.user.id)
    // console.log(values)
    if(!values)
       return res.status(403).json({message:"you are not admin (ONLY ADMIN CAN ACCESS IT)"})
let body = req.body

// console.log(body)
let candade = new candidateModel(body)
let saved_data = await candade.save()

   await client.del("CandidateData")
   
 res.status(200).json({ 
      message: "candade is generated ",
      candidade :saved_data
    });
  }catch(err){
    console.log(err )
  }

   })
   //for gett all the voters data
   app.get('/voters/view',jwtauthmeddlewaer,async(req,res)=>{
  try{

    let values =await verify_person_is_admin(req.user.id)
    // console.log(values)
    if(!values)
       return res.status(403).json({message:"you are not admin (ONLY ADMIN CAN ACCESS IT)"})

 let getter =await client.get("VoterData")
  if(!getter) {
    let user = await votermodel.find()
    if(!user) return res.status(404).json({"message": "Not found"})
      let result=await client.setEx("VoterData" ,300 ,JSON.stringify(user) )
    // console.log(result)
      if (!result) return res.status(500).json({message: "internal server error" })

      // console.log("cache miss in voter view") 
      return res.status(200).json({message: "data is comming from sirver" ,data: user})
   
  }else {
  let user =JSON.parse(getter)
  // console.log('cache hitt yaaaa in voter viedww')
   res.status(200).json({ 
      message: "Data is fetch from the cache",
      data: user 
    })
}
  }catch(err){
    console.log(err )
  }

   })



//for candidate update
app.put('/candidate/:candidateId',jwtauthmeddlewaer,async(req,res)=>{
  try{

    let values =await verify_person_is_admin(req.user.id)
    // console.log(values)
    if(!values)
       return res.status(403).json({message:"you are not admin (ONLY ADMIN CAN ACCESS IT)"})
let idgetting = req.params.candidateId
// console.log(idgetting)
let body = req.body
let response =await candidateModel.findByIdAndUpdate(idgetting,body,{new: true})
if(!response) return res.status(404).json({message:' it is not valid information'})

 res.status(200).json({ 
      message: "candade is updated ",
      newValue : response
    });
  }catch(err){
    console.log(err )
  }

   })

//for candidate delete
app.delete('/candidate/user/:candidateId',jwtauthmeddlewaer,async(req,res)=>{
  try{

    let values =await verify_person_is_admin(req.user.id)
    if(!values)
       return res.status(403).json({message:"you are not admin (ONLY ADMIN CAN ACCESS)"})
let idgetting = req.params.candidateId

let response =await candidateModel.findByIdAndDelete(idgetting)
if(!response) return res.status(404).json({message:'candidate is not found'})

      await client.del("CandidateData");

 res.status(200).json({ 
      message: "candade is deleted "
    });
  }catch(err){
    console.log(err )
      return res.status(500).json({
      message: "Server error"
    });
  }

   })
//for giving the vote 
app.post('/vote/:candidateID',jwtauthmeddlewaer,async(req,res)=>{
  try{
    let usersID = req.user.id
    let candidateID = req.params.candidateID
    let votermodel1 = await votermodel.findById(usersID)
    // console.log(votermodel1)
    if(!votermodel1)
       return res.status(403).json({message:"User not Defined"})
    let candidateModel2 = await candidateModel.findById(candidateID)
     if(!candidateModel2)
       return res.status(403).json({message:"Candidate is not Defined"})
      
       if(votermodel1.isvited)
       return res.status(403).json({message:"you are already voted"})
       if(votermodel1.statuse ==="admin")
       return res.status(200).json({message:"you are addmin"})

// console.log(body)
   votermodel1.isvited = true
   await votermodel1.save();
candidateModel2.voter.push({users: usersID})
  candidateModel2.voatCount+=1
 await candidateModel2.save() 
     await client.del("CandidateData");
     await client.del("VoterData");
 return res.status(200).json({message:"You are congrulation"})
 
  }catch(err){
    console.log(err )
  }

   })

 app.get("/candidates/view", async(req,res)=>{
  try{
     let getter =await client.get("CandidateData")
  if(!getter) {
    let candidates =  await candidateModel.find({}).sort({voatCount: -1 })
    if(!candidates) return res.status(404).json({"message": "Not found"})
      let result=await client.setEx("CandidateData" ,300 ,JSON.stringify(candidates) )
      if (!result) return res.status(500).json({message: "internal server error" })

      // console.log("cache miss in the Candidate Data ") 
      return res.status(200).json({message: "data is comming from sirver" ,data: candidates})
   
  }else {
  let candidates =JSON.parse(getter)
  // console.log('cache hit yaaaa in voter viedww')
  return res.status(200).json({ 
      message: "Data is fetch from the cache",
      data: candidates 
    })
}
  }catch(err){
    console.log(err)
  }
 })