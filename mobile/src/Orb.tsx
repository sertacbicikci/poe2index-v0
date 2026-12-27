import React,{useState} from 'react';
import {Image,Text,View} from 'react-native';
import type {Quote} from './model';

// These are the same currency icon paths used by the site's exchange catalogue.
const art:Record<string,string>={divine:'CurrencyModValues',exalted:'CurrencyAddModToRare',mirror:'CurrencyDuplicate',chaos:'CurrencyRerollRare',regal:'CurrencyUpgradeMagicToRare',vaal:'CurrencyVaal'};
export function Orb({quote,id,size=26}:{quote?:Quote;id:string;size?:number}){
 const [failed,setFailed]=useState<string[]>([]);
 const fallback=art[id]?'https://web.poecdn.com/image/Art/2DItems/Currency/'+art[id]+'.png?scale=1&scaleIndex=0&w=1&h=1':'';
 const uri=[quote?.iconUrl,fallback].find(url=>url&&/^https:\/\//i.test(url)&&!failed.includes(url));
 return <View style={{width:size,height:size,flexShrink:0,alignItems:'center',justifyContent:'center'}} accessible={false}>
 {uri?<Image key={uri} source={{uri}} style={{width:size,height:size}} resizeMode="contain" accessible={false} onError={()=>setFailed(previous=>previous.includes(uri)?previous:[...previous,uri])}/>:<Text style={{color:'#eac07a'}}>◇</Text>}
 </View>;
}
