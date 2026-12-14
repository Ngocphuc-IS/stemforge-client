import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createDeferredDelete } from "../lib/deferredDelete";
import { deleteSavedMix } from "../lib/savedMixApi";
import { getToken } from "../lib/api";
import { useOwnerRequest } from "./useOwnerRequest";
export default function useUndoMixDelete(onSettled) {
  const [pending,setPending]=useState(null),manager=useRef(null),callback=useRef(onSettled),owner=useRef(null);
  const begin=useOwnerRequest();
  useLayoutEffect(()=>{callback.current=onSettled;},[onSettled]);
  useEffect(()=>{
    const controller=createDeferredDelete({notify:setPending,valid:()=>owner.current===getToken(),
      commit:async mix=>{const request=begin();await deleteSavedMix(mix._id,mix.revision,request.signal);},
      settled:(error,mix)=>callback.current(error,mix)});
    manager.current=controller;
    return()=>{controller.dispose();manager.current=null;};
  },[begin]);
  return {pending,schedule:mix=>{if(manager.current?.getSnapshot())return false;owner.current=getToken();return manager.current?.schedule(mix);},undo:()=>manager.current?.undo(),pause:(reason,on)=>manager.current?.pause(reason,on)};
}
