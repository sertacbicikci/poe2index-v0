import React,{useState} from 'react';
import {Image,Text} from 'react-native';
import type {Quote} from './model';
const art:Record<string,string>={divine:'CurrencyModValues',exalted:'CurrencyAddModToRare',mirror:'CurrencyDuplicate',chaos:'CurrencyRerollRare',regal:'CurrencyUpgradeMagicToRare',vaal:'CurrencyVaal'};
export function Orb({quote,id,size=26}:{quote?:Quote;id:string;size?:number}){
 const [failed,setFailed]=useState('');
 const uri=quote?.iconUrl|| (art[id]?'https://web.poecdn.com/image/Art/2DItems/Currency/'+art[id]+'.png?scale=1&scaleIndex=0&w=1&h=1':'');
 return uri&&uri!==failed?<Image source={{uri}} style={{width:size,height:size}} resizeMode="contain" onError={()=>setFailed(uri)}/>:<Text style={{color:'#eac07a'}}>◇</Text>;
}
