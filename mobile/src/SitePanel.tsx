import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,BackHandler,Linking,Pressable,StyleSheet,Text,View} from 'react-native';
import {WebView} from 'react-native-webview';
import {SITE} from './model';

function navigate(url:string){
  if(url==='about:blank'||/^https:\/\/(www\.)?poe2index\.com(\/|$)/i.test(url))return true;
  if(/^https:\/\//i.test(url)) Alert.alert('External link',url,[
    {text:'Cancel',style:'cancel'},
    {text:'Open in browser',onPress:()=>void Linking.openURL(url).catch(()=>Alert.alert('Could not open link'))}
  ]);
  return false;
}
export function SitePanel({path,close}:{path:string;close:()=>void}){
  const web=useRef<WebView<unknown>>(null);
  const [back,setBack]=useState(false),[busy,setBusy]=useState(true),[failed,setFailed]=useState(false);
  const [attempt,retry]=useState(0);
  const goBack=()=>back&&!failed?web.current?.goBack():close();
  useEffect(()=>{
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{goBack();return true});
    return ()=>listener.remove();
  },[back,failed,close]);
  const refresh=()=>{if(failed){setBack(false);setFailed(false);setBusy(true);retry(n=>n+1)}else web.current?.reload()};
  return <View style={styles.page}>
    <View style={styles.bar}>
      <Pressable onPress={goBack}><Text style={styles.link}>‹ Back</Text></Pressable>
      {busy&&!failed&&<ActivityIndicator color="#eac07a"/>}
      <Pressable onPress={refresh}><Text style={styles.link}>Refresh</Text></Pressable>
      <Pressable onPress={close}><Text style={styles.link}>Close</Text></Pressable>
    </View>
    {failed?<View style={styles.empty}><Text style={{color:'#eee'}}>Couldn’t load this page.</Text>
      <Pressable onPress={refresh}><Text style={styles.link}>Try again</Text></Pressable></View>:
    <WebView<unknown> ref={web} key={attempt} style={styles.page} source={{uri:SITE+path}}
      originWhitelist={['*']} onShouldStartLoadWithRequest={request=>navigate(request.url)}
      onOpenWindow={({nativeEvent:{targetUrl}})=>{if(navigate(targetUrl)&&targetUrl.startsWith('https://'))web.current?.injectJavaScript('location.assign('+JSON.stringify(targetUrl)+');true;')}}
      onNavigationStateChange={state=>setBack(state.canGoBack)}
      onLoadStart={()=>setBusy(true)} onLoadEnd={()=>setBusy(false)}
      onError={()=>setFailed(true)} onHttpError={e=>{if(e.nativeEvent.url===SITE+path)setFailed(true)}}
      allowsBackForwardNavigationGestures thirdPartyCookiesEnabled={false} allowFileAccess={false} mixedContentMode="never"/>}
  </View>
}
const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#0b0d10'},empty:{flex:1,alignItems:'center',justifyContent:'center'},
  bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:6},
  link:{padding:13,color:'#eac07a',fontWeight:'600'}
});
