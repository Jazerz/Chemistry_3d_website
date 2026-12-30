import katex from 'katex'

export default function Formula({value}:{value:string}){
  return <span className="formula" dangerouslySetInnerHTML={{__html:katex.renderToString(value,{throwOnError:false,strict:'ignore'})}}/>
}
