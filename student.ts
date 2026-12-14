export function studentName(value:unknown){
 if(typeof value!=='string')return ''
 const name=value.normalize('NFC').trim().replace(/ +/g,' ')
 return /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .·_-]{0,11}$/u.test(name)?name:''
}
