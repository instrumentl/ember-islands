import { getOwner } from "@ember/application";
import Component, { getComponentTemplate } from "@ember/component";
import Ember from "ember";
const { Logger } = Ember;

export default function getRenderComponent(emberObject) {
  let owner = getOwner(emberObject);

  return function renderComponent({ name, attrs, element }) {
    let { component, layout } = lookupComponent(owner, name);

    if (!component) {
      ({ component, layout } = provideMissingComponentInProductionMode(
        owner,
        name
      ));
    }

    if (layout) {
      attrs.layout = layout;
    }

    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
    let componentInstance = component.create(attrs);
    componentInstance.appendTo(element);

    return componentInstance;
  };
}

function lookupComponent(owner, name) {
  let componentLookupKey = `component:${name}`;
  let component = owner.factoryFor(componentLookupKey);

  // Co-located templates are associated with the component class itself and
  // are not resolvable as `template:components/<name>`, so read them off the
  // class first — the same order Ember's own `lookupComponentPair` uses.
  let layout = component && component.class && getComponentTemplate(component.class);

  if (!layout) {
    layout = owner.lookup(`template:components/${name}`);
  }

  if (layout && !component) {
    owner.register(componentLookupKey, Component);
    component = owner.factoryFor(componentLookupKey);
  }

  return { component, layout };
}

function missingComponentMessage(name) {
  return `ember-islands could not find a component named "${name}" in your Ember application.`;
}

function provideMissingComponentInProductionMode(owner, name) {
  Logger.error(missingComponentMessage(name));

  return lookupComponent(owner, "ember-islands/missing-component");
}
