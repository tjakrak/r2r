package store

import (
	"testing"

	"r2r/internal/control"
)

func TestDisplayedFamilyModelMatchesControlModelPriority(t *testing.T) {
	models := []control.Model{
		{FamilyID: "etch", Revision: 1, Status: "superseded", Name: "Original name"},
		{FamilyID: "etch", Revision: 2, Status: "approved", Name: "Production name"},
		{FamilyID: "etch", Revision: 3, Status: "draft", Name: "Proposed name"},
		{FamilyID: "other", Revision: 4, Status: "approved", Name: "Other name"},
	}
	selected, ok := displayedFamilyModel(models, "etch")
	if !ok || selected.Name != "Production name" {
		t.Fatalf("approved revision should remain the family display name: %+v, %t", selected, ok)
	}
	models[2].Status = "approved"
	models[1].Status = "superseded"
	selected, ok = displayedFamilyModel(models, "etch")
	if !ok || selected.Name != "Proposed name" {
		t.Fatalf("new approved revision should become the family display name: %+v, %t", selected, ok)
	}
	if _, ok := displayedFamilyModel(models, "missing"); ok {
		t.Fatal("missing family should not select a model")
	}
}

func TestDisplayedFamilyModelTracksDraftRenameBeforeFirstApproval(t *testing.T) {
	models := []control.Model{{FamilyID: "new", Revision: 1, Status: "draft", Name: "Renamed draft"}}
	selected, ok := displayedFamilyModel(models, "new")
	if !ok || selected.Name != "Renamed draft" {
		t.Fatalf("draft-only family should use its draft name: %+v, %t", selected, ok)
	}
}
