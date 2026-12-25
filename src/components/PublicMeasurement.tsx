import React,{useEffect,useState} from 'react';
import {Analytics} from '@vercel/analytics/react';
import {allowPublicMeasurement,filterPageView} from '../utils/analytics';

export function PublicMeasurement(){
  const [enabled,setEnabled]=useState(allowPublicMeasurement);
  useEffect(()=>{
    const refresh=()=>setEnabled(allowPublicMeasurement());
    const events=['alamin-consent-change','storage','popstate','hashchange'];
    events.forEach(name=>window.addEventListener(name,refresh));
    refresh();
    return ()=>events.forEach(name=>window.removeEventListener(name,refresh));
  },[]);
  return enabled?<Analytics beforeSend={filterPageView}/>:null;
}
