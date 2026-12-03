import React, {useEffect,useState} from 'react';
import {ScrollView,View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {supabase} from '@/lib/supabase';
const statuses=['pending_review','contacted','quoted','declined','cancelled'] as const;
type Status=typeof statuses[number];
type Inquiry={id:string;service:string;name:string;email:string;phone:string;pickup:string;destination:string;requested_for:string;notes:string;status:Status};
export default function GuestInquiries(){
 const [rows,setRows]=useState<Inquiry[]>([]);
 const [notice,setNotice]=useState('Loading…');
 const [busy,setBusy]=useState(false);
 async function load(){
  setBusy(true);setRows([]);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||user?.app_metadata?.role!=='admin'){setNotice('Administrator access required.');return;}
   const {data,error}=await supabase.from('guest_transport_inquiries').select('id,service,name,email,phone,pickup,destination,requested_for,notes,status').order('created_at',{ascending:false}).limit(100);
   if(error)throw error;
   setRows((data||[]) as Inquiry[]);setNotice(data?.length?'':'No inquiries yet.');
  }catch{setNotice('Unable to load inquiries.');}finally{setBusy(false);}
 }
 useEffect(()=>{void load();},[]);
 async function update(row:Inquiry,status:Status){
  setBusy(true);
  try{
   const {data,error}=await supabase.from('guest_transport_inquiries').update({status}).eq('id',row.id).eq('status',row.status).select('id').single();
   if(error||!data)throw Error('Update failed');
   await load();
  }catch{setNotice('Unable to update status. Refresh and try again.');}finally{setBusy(false);}
 }
 return <ScrollView contentContainerStyle={s.page}><Text style={s.title}>Guest quote requests</Text><TouchableOpacity disabled={busy} onPress={load}><Text style={s.link}>Refresh</Text></TouchableOpacity><Text accessibilityRole="alert" style={s.text}>{notice}</Text>{rows.map(row=><View key={row.id} style={s.card}><Text style={s.title}>{row.name}</Text><Text style={s.text}>{row.service} · {row.status}</Text><Text style={s.text}>{row.email} · {row.phone}</Text><Text style={s.text}>{row.pickup} → {row.destination}</Text><Text style={s.text}>{new Date(row.requested_for).toLocaleString()}</Text><Text style={s.text}>{row.notes}</Text>{statuses.filter(status=>status!==row.status).map(status=><TouchableOpacity key={status} disabled={busy} onPress={()=>update(row,status)}><Text style={s.link}>Mark {status.replace(/_/g,' ')}</Text></TouchableOpacity>)}</View>)}</ScrollView>;
}
const s=StyleSheet.create({page:{padding:24,paddingTop:55,backgroundColor:'#111',flexGrow:1,gap:12},card:{padding:16,backgroundColor:'#222',borderRadius:12,gap:8},title:{color:'#fff',fontSize:22,fontWeight:'700'},text:{color:'#fff'},link:{color:'#9bbcf7',paddingVertical:8}});
