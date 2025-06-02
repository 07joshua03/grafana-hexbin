import { PanelPlugin } from '@grafana/data';
import { SimpleOptions } from './types';
import { SimplePanel } from './components/SimplePanel';

export const plugin = new PanelPlugin<SimpleOptions>(SimplePanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'text',
      name: 'Simple text option',
      description: 'Description of panel option',
      defaultValue: 'Default value of text input option',
    })
    .addBooleanSwitch({
      path: 'showSeriesCount',
      name: 'Show series counter',
      defaultValue: false,
    })
    .addTextInput({
      path: 'longitude',
      name: 'Longitude column',
      description: 'Column name of longitude values',
      defaultValue: 'longitude',
    })
    .addTextInput({
      path: 'latitude',
      name: 'Latitude column',
      description: 'Column name of latitude values',
      defaultValue: 'latitude',
    })
    .addTextInput({
      path: 'value',
      name: 'Value column',
      description: 'Column name of values',
      defaultValue: 'rtt',
    });
});
