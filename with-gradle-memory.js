const { withGradleProperties, createRunOncePlugin } = require('@expo/config-plugins');

// O R8 não termina com os 2 GB do template do React Native: a build fica presa em
// minifyReleaseWithR8, com a memória cheia.
const JVM_ARGS = '-Xmx5g -XX:MaxMetaspaceSize=1g';

function withGradleMemory(config) {
  return withGradleProperties(config, cfg => {
    cfg.modResults = cfg.modResults
      .filter(item => !(item.type === 'property' && item.key === 'org.gradle.jvmargs'))
      .concat({ type: 'property', key: 'org.gradle.jvmargs', value: JVM_ARGS });
    return cfg;
  });
}

module.exports = createRunOncePlugin(withGradleMemory, 'with-gradle-memory', '1.0.0');
