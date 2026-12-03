sap.ui.define([
    "cuprum/zetiqueta5/controller/BaseController",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    'sap/m/Token'
], function (BaseController, MessageToast, MessageBox, Token) {
    "use strict";

    return BaseController.extend("cuprum.zetiqueta5.controller.Main", {

        onInit: function () {
            // Ya no necesitas guardar el resourceBundle

            let oLocalModel = new sap.ui.model.json.JSONModel({
                invoicesArray: [],
                urlParameters: "",
                handUnitsCount: 0,
                items: []
            }); ///local/handUnitsCount

            this.getView().setModel(oLocalModel, "local");


        },

        onReimprimir: function () {
            var oView = this.getView();
            var sFolio = oView.byId("reimpFolio").getValue().trim();
            var sFolioFinal = oView.byId("reimpFolioFinal").getValue().trim();

            if (!sFolio) {
                MessageBox.warning(this.getResourceBundle().getText("msgFolioInvalido"));
                return;
            }

            // Construir URL para consulta de folio o rango
            let oUrl = "/PDFStandard(handunit='" + sFolio + "',handunit2='" + sFolioFinal + "')";
            var oModel = this.getModel("ZSB_STANDARD_LABELS");

            if (!oModel) {
                MessageBox.error(this.getResourceBundle().getText("msgModeloNoDisponible"));
                return;
            }

            this.sendRequest(oModel, oUrl);


        },

        UrlReimprimir: function (oModel, sFolio, sFolioFinal) {

            let oUrl = "/PDFStandard(handunit='" + sFolio + "')";



        },

        onParticionar: function () {
            var oView = this.getView();
            var sFolio = oView.byId("partFolio").getValue().trim(); // 98765432114
            var sCant1 = oView.byId("cant1").getValue().trim(); // 500
            var sCant2 = oView.byId("cant2").getValue().trim(); // 500

            if (!sFolio || !sCant1 || !sCant2) {
                MessageBox.warning(this.getResourceBundle().getText("msgParticionar"));
                return;
            }

            // Erick 23-092025
            var oModel = this.getModel("ZSB_STANDARD_LABELS");
            var oUrl = "/PDFStParticion(handunit='" + sFolio + "',quan1='" + sCant1 + "',quan2='" + sCant2 + "')";

            if (!oModel) {
                MessageBox.error(this.getResourceBundle().getText("msgModeloNoDisponible"));
                return;
            }


            this.sendRequest(oModel, oUrl);
        },

        onUnificar: function () {
            var oView = this.getView();
            var sFolio_1 = oView.byId("uniFolio1").getValue().trim(); // 300000011
            var sFolio_2 = oView.byId("uniFolio2").getValue().trim(); // 300000020


            if (!sFolio_1 || !sFolio_2) {
                MessageBox.warning(this.getResourceBundle().getText("msgParticionar"));
                return;
            }

            var oModel = this.getModel("ZSB_STANDARD_LABELS");
            var oUrl = "/PDFStUnificacion(handunit1='" + sFolio_1 + "',handunit2='" + sFolio_2 + "')";

            if (!oModel) {
                MessageBox.error(this.getResourceBundle().getText("msgModeloNoDisponible"));
                return;
            }

            this.sendRequest(oModel, oUrl);
        },

        onPressButtonList: function (oEvent) {

            if (!this._oInvoicesDialog) {
                this._oInvoicesDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "cuprum.zetiqueta5.view.fragments.ListaReimpresion",
                    this
                );
                this.getView().addDependent(this._oInvoicesDialog);
                this._resetInvoices();
            }

            this._oInvoicesDialog.open();

        },

        onCloseInvoicesDialog: function () {
            this._resetInvoices();
            this._oInvoicesDialog.close();
        },

        onConfirmInvoices: function () {
            let oBundle = this.getResourceBundle();

            let iCount = this.getView()
                .getModel("local")
                .getProperty("/handUnitsCount");

            if (iCount <= 1) {
                let errorMinToken = oBundle.getText("errorMinTokens");
                sap.m.MessageBox.warning(errorMinToken);
                return;
            }

            this._oInvoicesDialog.close();
        },



        _resetInvoices: function () {
            const oLocalModel = this.getView().getModel("local");
            let oBundle = this.getResourceBundle();
            let oContadorInput = this.getView().byId("contadorHU");
            let resetToken = 0;


            oLocalModel.setProperty("/invoicesArray", []);
            oLocalModel.setProperty("/handUnitsCount", resetToken);
            oLocalModel.setProperty("/urlParameters", "");
            oContadorInput.setText(oBundle.getText("contadorItems", [resetToken]));

            this.byId("multiInputList").removeAllTokens();
        },


        onInvoicesLiveChange: function (oEvent) {

            var oMultiHU = this.getView().byId("multiInputList");
            let sValue = oEvent.getParameter("value");
            let oTokens = sValue.split(' ');
            let tokensLength = oTokens.length;
            let localModel = this.getView().getModel("local").getData();
            let oBundle = this.getResourceBundle();
            let oContadorInput = this.getView().byId("contadorHU");


            //Validar cantidad de items
            if (tokensLength > 100) {
                let errorLimitTokens = oBundle.getText("errorLimitTokens", [tokensLength]);

                MessageBox.error(errorLimitTokens, {
                    onClose: function (sAction) {
                        oMultiHU.setValue("");
                    }

                });
                return;
            }
            

            oMultiHU.addValidator(this._fnValidator);

            // Construir url
            let oUrlParameter = this._buildUrl(sValue); 
            this.getView().getModel("local").setProperty("/handUnitsCount", tokensLength);
            oContadorInput.setText(oBundle.getText("contadorItems", [tokensLength]));
            this.getView().getModel("local").setProperty("/urlParameters", oUrlParameter);
            //console.log(localModel);
        },

        // add validator
        _fnValidator: function (args) {
            var text = args.text;
            return new Token({ key: text, text: text });
        },

        _buildUrl: function (sValue) {
            let oUrlParameter = "(handunit='0";
            let _list = sValue.split(" ");

            _list.forEach((token, index) => {
                //console.log(`index and token ${index} ${token}`);
                oUrlParameter += `,${token}`;

            });


            oUrlParameter = oUrlParameter.replace("0,", "");  
            oUrlParameter += `')`;

            //console.log(oUrlParameter);

            return oUrlParameter;

        },

        onPrintList: function () {

            // Construir URL para consulta de una lista de hand units
            let oUrlParams = this.getView().getModel("local").getProperty("/urlParameters");
            let oUrl = `/PDFStandard_SEL${oUrlParams}`;
            var oModel = this.getModel("ZSB_STANDARD_LABELS");

            if (!oModel) {
                MessageBox.error(this.getResourceBundle().getText("msgModeloNoDisponible"));
                return;
            }

            console.log(oModel + oUrl);
            this.sendRequest(oModel, oUrl);

        }


    });
});
