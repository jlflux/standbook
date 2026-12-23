import {defineConfig} from 'vite'
export default defineConfig({
  build:{
    rolldownOptions:{
      output:{codeSplitting:{groups:[{name:'directory',test:/app[\\/](venues|history|eras)\.json/}]}},
      onLog(level,log,defaultHandler){
        if(log.code==='MODULE_LEVEL_DIRECTIVE' && log.message.includes('use client'))return
        defaultHandler(level,log)
      }
    }
  }
})
