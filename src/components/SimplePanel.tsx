//@ts-nocheck
//Yeah this typescript nocheck shouldn't really be here should it...
import React, { useEffect, useRef } from 'react';
import { GrafanaTheme2, PanelProps } from '@grafana/data';
import { SimpleOptions } from 'types';
import { PanelDataErrorView } from '@grafana/runtime';
import { useTheme2 } from '@grafana/ui';
//TODO: Properly import this worlddata using JSON.readFile or something instead of importing it like this
import worldData from './countries-50m.json';
import * as D3 from 'd3';
import * as topojsonClient from 'topojson-client';
import * as d3Hexbin from 'd3-hexbin';
import * as topojsonTypes from 'topojson-specification';
import { GeoJsonProperties, BBox } from 'geojson';

interface Props extends PanelProps<SimpleOptions> {}

interface Probe {
  avgrtt: number;
  longitude: number;
  latitude: number;
}

class WowTopology implements topojsonTypes.Topology {
  type: 'Topology' = 'Topology';
  objects!: topojsonTypes.Objects<GeoJsonProperties>;
  arcs: topojsonTypes.Arc[] = [];
  transform?: topojsonTypes.Transform | undefined;
  bbox?: BBox | undefined;
}

class WowGeometryObject implements topojsonTypes.GeometryCollection {
  type: 'GeometryCollection' = 'GeometryCollection';
  geometries: Array<topojsonTypes.GeometryObject<{}>> = [];
  id?: string | number | undefined;
  properties?: {} | undefined;
  bbox?: BBox | undefined;
}

function render_data(probes: Probe[], chart: any, width: number, height: number, theme: GrafanaTheme2) {
  const marginTop = 20;
  const svg = D3.create('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height])
    .attr('style', 'max-width: 100%; height: auto;');

  const projection = D3.geoEqualEarth().fitExtent(
    [
      [2, marginTop + 2],
      [width - 2, height],
    ],
    { type: 'Sphere' }
  );
  const path: D3.GeoPath = D3.geoPath(projection);

  let topology: topojsonTypes.Topology = Object.assign(new WowTopology(), worldData);
  let obj: topojsonTypes.GeometryObject = Object.assign(new WowGeometryObject(), worldData.objects.countries);

  const world = topojsonClient.mesh(topology, obj);
  const countries = topojsonClient.feature(topology, obj);

  const hexbin = d3Hexbin
    .hexbin()
    .extent([
      [0, 0],
      [width, height],
    ])
    .radius(8)
    .x((d) => d.xy[0])
    .y((d) => d.xy[1]);

  //@ts-ignore
  const bins = hexbin(probes.map((d) => ({ xy: projection([d.longitude, d.latitude]), rtt: d.avgrtt }))).map((d) => {
    d.rtt = D3.median(d, (x) => x.rtt);
    return d;
  });

  //
  const extent: [any, any] = D3.extent(bins, (d) => d.rtt);
  const color = D3.scaleSequentialLog(extent, (d) => {
    const x = 1 - d;
    return D3.interpolateRdYlGn(x);
  });

  svg
    .append('path')
    .datum({ type: 'Sphere' })
    .attr('fill', theme.colors.background.primary)
    .attr('stroke', theme.colors.secondary.border)
    .attr('d', path);

  svg
    .append('g')
    .selectAll('path')
    .data(countries.features)
    .join('path')
    .attr('fill', theme.colors.secondary.main)
    .attr('d', path);

  //TODO remove this line?
  // svg.append('path').datum(world).attr('fill', 'black').attr('stroke', theme.colors.primary.main).attr('stroke-width', 0.5);

  svg
    .append('g')
    .selectAll('path')
    .data(bins)
    .join('path')
    .attr('transform', (d) => `translate(${d.x},${d.y})`)
    .attr('d', hexbin.hexagon(8))
    .attr('fill', (d) => {
      let x = color(d.rtt);
      x = D3.hsl(x);
      x.opacity = 0.8;
      return x + '';
    })
    .attr('stroke', theme.colors.secondary.border)
    .append('title')
    .text((d) => `${d.rtt} ms median rtt\n${d.length} probes`);

  chart.current.innerHTML = '';
  chart.current.append(svg.node());
}

export const SimplePanel: React.FC<Props> = ({ options, data, width, height, fieldConfig, id }) => {
  // const styles = useStyles2(getStyles);
  const theme: GrafanaTheme2 = useTheme2();

  const chart = useRef<HTMLElement>();

  useEffect(() => {
    if (chart.current) {
      chart.current.innerHTML = '';

      let longitudes: any[] = [];
      let latitudes: any[] = [];
      let rtts: any[] = [];

      //TODO make options.longitude regex strings instead of direct string comparisons
      data.series[0].fields.forEach((column) => {
        if (column.name === options.longitude) {
          longitudes = column.values;
        } else if (column.name === options.latitude) {
          latitudes = column.values;
        } else if (column.name === options.value) {
          rtts = column.values;
        }
      });

      let probes: Probe[] = rtts.map((x, i) => {
        return { latitude: latitudes[i], longitude: longitudes[i], avgrtt: x };
      });

      render_data(probes, chart, width, height, theme);
    }
  });

  if (data.series.length === 0) {
    return <PanelDataErrorView fieldConfig={fieldConfig} panelId={id} data={data} needsStringField />;
  }

  return <div ref={chart}></div>;
};
