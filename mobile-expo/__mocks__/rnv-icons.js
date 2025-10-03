const React = require('react');
const { Text } = require('react-native');
module.exports = new Proxy({}, {
	get: (_t, p) => (props) => React.createElement(Text, { accessibilityRole: 'image', ...props }, `<Icon ${String(p)} />`)
});
